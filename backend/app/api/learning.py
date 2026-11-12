from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.learning import AdaptiveQuiz, Concept, Lesson, QuizSubmission, Subject
from app.models.user import User
from app.schemas.learning import (
    AdaptiveQuizOut,
    CurriculumRagQuery,
    CurriculumRagResponse,
    LearningDashboardResponse,
    LessonOut,
    OfflineSyncRequest,
    OfflineSyncResponse,
    QuizResultResponse,
    QuizSubmitRequest,
    SubjectOut,
)
from app.services.adaptive_engine import (
    get_or_create_student_mastery,
    get_student_learning_overview,
    update_mastery_from_quiz,
)
from app.services.curriculum_rag import generate_rag_explanation, retrieve_curriculum_chunks

router = APIRouter(prefix="/learning", tags=["Adaptive Learning"])


@router.get("/dashboard", response_model=LearningDashboardResponse)
def get_learning_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningDashboardResponse:
    """Return student knowledge profile, mastery, weak topics, and personalized pathway."""
    overview = get_student_learning_overview(db, current_user)
    return LearningDashboardResponse(
        overall_mastery=overview["overall_mastery"],
        mastery_status=overview["mastery_status"],
        weak_topics=overview["weak_topics"],
        knowledge_graph=overview["knowledge_graph"],
        recommended_lessons=overview["recommended_lessons"],
        enrolled_subjects=[SubjectOut.model_validate(s) for s in overview["enrolled_subjects"]],
    )


@router.get("/subjects", response_model=list[SubjectOut])
def list_subjects(
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SubjectOut]:
    subjects = db.scalars(select(Subject).order_by(Subject.code)).all()
    return [SubjectOut.model_validate(s) for s in subjects]


@router.get("/lessons/{lesson_id}", response_model=LessonOut)
def get_lesson(
    lesson_id: str,
    lang: str = "en",
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LessonOut:
    lesson = db.get(Lesson, lesson_id)
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found.")

    content = (
        lesson.content_kn
        if lang == "kn"
        else lesson.content_hi
        if lang == "hi"
        else lesson.content_en
    )
    audio = (
        lesson.audio_url_kn
        if lang == "kn"
        else lesson.audio_url_hi
        if lang == "hi"
        else lesson.audio_url_en
    )

    # Contextual RAG citations
    chunks = retrieve_curriculum_chunks(db, lesson.title, subject_id=lesson.subject_id, top_k=2)
    sources = [
        {"title": c.title, "snippet": c.content[:160] + "...", "score": score}
        for c, score in chunks
    ]

    return LessonOut(
        id=lesson.id,
        concept_id=lesson.concept_id,
        subject_id=lesson.subject_id,
        title=lesson.title,
        summary=lesson.summary,
        content=content,
        language=lang,
        estimated_minutes=lesson.estimated_minutes,
        audio_url=audio,
        source_references=sources,
    )


@router.get("/quiz/{concept_id}", response_model=AdaptiveQuizOut)
def get_adaptive_quiz(
    concept_id: str,
    lang: str = "en",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AdaptiveQuizOut:
    concept = db.get(Concept, concept_id)
    if concept is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Concept not found.")

    m = get_or_create_student_mastery(db, current_user.id, concept.id)
    target_difficulty = (
        "beginner" if m.mastery_score < 0.45 else "advanced" if m.mastery_score >= 0.75 else "intermediate"
    )

    quiz = db.scalar(
        select(AdaptiveQuiz)
        .where(AdaptiveQuiz.concept_id == concept_id, AdaptiveQuiz.difficulty == target_difficulty)
        .limit(1)
    )
    if quiz is None:
        quiz = db.scalar(select(AdaptiveQuiz).where(AdaptiveQuiz.concept_id == concept_id).limit(1))
    if quiz is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No quiz available for concept.")

    return AdaptiveQuizOut(
        id=quiz.id,
        concept_id=quiz.concept_id,
        concept_name=concept.name,
        difficulty=quiz.difficulty,
        question_text=quiz.question_text,
        options=quiz.options,
        language=lang,
    )


@router.post("/quiz/submit", response_model=QuizResultResponse)
def submit_quiz_answer(
    payload: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuizResultResponse:
    quiz = db.get(AdaptiveQuiz, payload.quiz_id)
    if quiz is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")

    is_correct = payload.selected_option == quiz.correct_option_index
    sub = QuizSubmission(
        student_id=current_user.id,
        concept_id=quiz.concept_id,
        quiz_id=quiz.id,
        selected_option=payload.selected_option,
        is_correct=is_correct,
    )
    db.add(sub)
    db.flush()

    m_before = get_or_create_student_mastery(db, current_user.id, quiz.concept_id).mastery_score
    updated_m = update_mastery_from_quiz(db, current_user.id, quiz.concept_id, is_correct)

    explanation = (
        quiz.explanation_kn
        if payload.language == "kn"
        else quiz.explanation_hi
        if payload.language == "hi"
        else quiz.explanation_en
    )

    return QuizResultResponse(
        is_correct=is_correct,
        correct_option_index=quiz.correct_option_index,
        selected_option_index=payload.selected_option,
        explanation=explanation,
        previous_mastery=m_before,
        new_mastery=updated_m.mastery_score,
        mastery_status=updated_m.status,
    )


@router.post("/offline-sync", response_model=OfflineSyncResponse)
def sync_offline_records(
    payload: OfflineSyncRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OfflineSyncResponse:
    """Synchronize pending quiz submissions cached in mobile SQLite when device reconnects."""
    synced = 0
    updated_records = []
    for item in payload.submissions:
        sub = QuizSubmission(
            student_id=current_user.id,
            concept_id=item.concept_id,
            quiz_id=item.quiz_id,
            selected_option=item.selected_option,
            is_correct=item.is_correct,
        )
        db.add(sub)
        m = update_mastery_from_quiz(db, current_user.id, item.concept_id, item.is_correct)
        updated_records.append({"concept_id": item.concept_id, "mastery_score": m.mastery_score})
        synced += 1

    db.commit()
    return OfflineSyncResponse(
        synced_count=synced,
        updated_masteries=updated_records,
        message=f"Successfully synchronized {synced} offline submission(s).",
    )


@router.post("/curriculum/rag", response_model=CurriculumRagResponse)
def query_curriculum_rag(
    payload: CurriculumRagQuery,
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CurriculumRagResponse:
    """RAG query returning syllabus-grounded context explanations and citations."""
    chunks = retrieve_curriculum_chunks(db, payload.query, payload.subject_id, payload.top_k)
    explanation, sources = generate_rag_explanation(payload.query, chunks)
    return CurriculumRagResponse(
        query=payload.query,
        grounded_explanation=explanation,
        sources=sources,
    )

