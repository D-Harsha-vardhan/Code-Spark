from datetime import datetime, timezone
from pathlib import Path
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, require_roles
from app.core.database import get_db
from app.models.grading import (
    AcademicRecord,
    AnswerSubmission,
    Assessment,
    AssessmentQuestion,
    GradingAuditLog,
    QuestionEvaluation,
)
from app.models.user import User, UserRole
from app.schemas.grading import (
    AcademicRecordOut,
    AssessmentCreate,
    AssessmentOut,
    BenchmarkRequest,
    BenchmarkResponse,
    ExtractedAnswersUpdateRequest,
    SubmissionApprovalRequest,
    SubmissionOut,
)
from app.services.grading_engine import evaluate_question_answer, run_grading_benchmark
from app.services.ocr_service import extract_text_from_submission, segment_answers

router = APIRouter(prefix="/grading", tags=["Intelligent Grading"])

UPLOAD_ROOT = Path(__file__).resolve().parents[2] / "uploads" / "answer_sheets"


def _load_submission(db: Session, submission_id: str) -> AnswerSubmission:
    submission = db.scalar(
        select(AnswerSubmission)
        .options(
            selectinload(AnswerSubmission.evaluations),
            selectinload(AnswerSubmission.audit_logs),
        )
        .where(AnswerSubmission.id == submission_id)
    )
    if submission is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found.")
    return submission


@router.get("/assessments", response_model=list[AssessmentOut])
def list_assessments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AssessmentOut]:
    """List assessments scoped by role."""
    query = select(Assessment).options(selectinload(Assessment.questions)).order_by(
        Assessment.created_at.desc()
    )
    if current_user.role == UserRole.TEACHER:
        query = query.where(Assessment.teacher_id == current_user.id)
    rows = db.scalars(query).all()
    return [AssessmentOut.model_validate(a) for a in rows]


@router.post("/assessments", response_model=AssessmentOut, status_code=status.HTTP_201_CREATED)
def create_assessment(
    payload: AssessmentCreate,
    current_user: User = Depends(require_roles(UserRole.TEACHER, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> AssessmentOut:
    """Create a subjective assessment with questions and marking rubrics."""
    total_marks = sum(q.max_marks for q in payload.questions)
    assessment = Assessment(
        teacher_id=current_user.id,
        class_code=payload.class_code.strip(),
        subject=payload.subject.strip(),
        title=payload.title.strip(),
        description=payload.description.strip() if payload.description else None,
        total_marks=total_marks,
    )
    db.add(assessment)
    db.flush()

    for q in payload.questions:
        db.add(
            AssessmentQuestion(
                assessment_id=assessment.id,
                question_number=q.question_number,
                prompt=q.prompt.strip(),
                max_marks=q.max_marks,
                expected_concepts=[c.strip() for c in q.expected_concepts if c.strip()],
                rubric_criteria=[c.model_dump() for c in q.rubric_criteria],
                reference_answer=q.reference_answer.strip() if q.reference_answer else None,
            )
        )

    db.commit()
    loaded = db.scalar(
        select(Assessment)
        .options(selectinload(Assessment.questions))
        .where(Assessment.id == assessment.id)
    )
    return AssessmentOut.model_validate(loaded)


@router.get("/assessments/{assessment_id}", response_model=AssessmentOut)
def get_assessment(
    assessment_id: str,
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AssessmentOut:
    assessment = db.scalar(
        select(Assessment)
        .options(selectinload(Assessment.questions))
        .where(Assessment.id == assessment_id)
    )
    if assessment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found.")
    return AssessmentOut.model_validate(assessment)


@router.get("/assessments/{assessment_id}/submissions", response_model=list[SubmissionOut])
def list_assessment_submissions(
    assessment_id: str,
    _teacher: User = Depends(require_roles(UserRole.TEACHER, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> list[SubmissionOut]:
    rows = db.scalars(
        select(AnswerSubmission)
        .options(
            selectinload(AnswerSubmission.evaluations),
            selectinload(AnswerSubmission.audit_logs),
        )
        .where(AnswerSubmission.assessment_id == assessment_id)
        .order_by(AnswerSubmission.created_at.desc())
    ).all()
    return [SubmissionOut.model_validate(s) for s in rows]


@router.post(
    "/assessments/{assessment_id}/submissions",
    response_model=SubmissionOut,
    status_code=status.HTTP_201_CREATED,
)
async def upload_answer_sheet(
    assessment_id: str,
    student_name: str = Form(...),
    student_email: str | None = Form(default=None),
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles(UserRole.TEACHER, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> SubmissionOut:
    """Upload a PDF, image, or text answer sheet for an assessment."""
    assessment = db.get(Assessment, assessment_id)
    if assessment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found.")

    UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)
    safe_name = Path(file.filename or "answer_sheet.pdf").name
    stored_name = f"{uuid.uuid4()}_{safe_name}"
    dest = UPLOAD_ROOT / stored_name
    content = await file.read()
    dest.write_bytes(content)

    matched_student: User | None = None
    if student_email:
        matched_student = db.scalar(select(User).where(User.email == student_email.lower().strip()))

    submission = AnswerSubmission(
        assessment_id=assessment.id,
        student_id=matched_student.id if matched_student else None,
        student_name=student_name.strip(),
        file_name=safe_name,
        file_type=file.content_type or "application/octet-stream",
        storage_path=str(dest),
        ocr_status="uploaded",
    )
    db.add(submission)
    db.flush()

    db.add(
        GradingAuditLog(
            submission_id=submission.id,
            actor_id=current_user.id,
            action="uploaded",
            note=f"Uploaded answer sheet '{safe_name}' for {submission.student_name}.",
        )
    )
    db.commit()
    return SubmissionOut.model_validate(_load_submission(db, submission.id))


@router.post("/submissions/{submission_id}/process-ocr", response_model=SubmissionOut)
def process_submission_ocr(
    submission_id: str,
    current_user: User = Depends(require_roles(UserRole.TEACHER, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> SubmissionOut:
    """Run OCR extraction and answer segmentation per question."""
    submission = _load_submission(db, submission_id)
    assessment = db.scalar(
        select(Assessment)
        .options(selectinload(Assessment.questions))
        .where(Assessment.id == submission.assessment_id)
    )
    assert assessment is not None

    ocr_result = extract_text_from_submission(Path(submission.storage_path), submission.file_type)
    q_numbers = [q.question_number for q in assessment.questions]
    segmented = segment_answers(ocr_result.raw_text, q_numbers)

    submission.raw_ocr_text = ocr_result.raw_text
    submission.ocr_confidence = ocr_result.confidence
    submission.ocr_engine = ocr_result.engine
    submission.ocr_status = "ocr_processed"

    existing_by_qid = {ev.question_id: ev for ev in submission.evaluations}
    for question in assessment.questions:
        extracted = segmented.get(question.question_number, "")
        ev = existing_by_qid.get(question.id)
        if ev is None:
            ev = QuestionEvaluation(
                submission_id=submission.id,
                question_id=question.id,
                extracted_answer=extracted,
                max_marks=question.max_marks,
                review_warning=ocr_result.warning,
            )
            db.add(ev)
        else:
            ev.extracted_answer = extracted
            ev.review_warning = ocr_result.warning

    db.add(
        GradingAuditLog(
            submission_id=submission.id,
            actor_id=current_user.id,
            action="ocr_processed",
            note=f"Engine={ocr_result.engine}, confidence={ocr_result.confidence}.",
        )
    )
    db.commit()
    return SubmissionOut.model_validate(_load_submission(db, submission.id))


@router.patch("/submissions/{submission_id}/extracted-answers", response_model=SubmissionOut)
def update_extracted_answers(
    submission_id: str,
    payload: ExtractedAnswersUpdateRequest,
    current_user: User = Depends(require_roles(UserRole.TEACHER, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> SubmissionOut:
    """Allow teacher to review and correct extracted answers before AI evaluation."""
    submission = _load_submission(db, submission_id)
    if payload.raw_ocr_text is not None:
        submission.raw_ocr_text = payload.raw_ocr_text

    by_qid = {ev.question_id: ev for ev in submission.evaluations}
    for item in payload.answers:
        ev = by_qid.get(item.question_id)
        if ev is not None:
            ev.extracted_answer = item.extracted_answer

    db.add(
        GradingAuditLog(
            submission_id=submission.id,
            actor_id=current_user.id,
            action="ocr_reviewed",
            note="Teacher reviewed/edited extracted answer text.",
        )
    )
    db.commit()
    return SubmissionOut.model_validate(_load_submission(db, submission.id))


@router.post("/submissions/{submission_id}/evaluate", response_model=SubmissionOut)
def evaluate_submission(
    submission_id: str,
    current_user: User = Depends(require_roles(UserRole.TEACHER, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> SubmissionOut:
    """Evaluate extracted answers against the rubric and suggest partial credit."""
    submission = _load_submission(db, submission_id)
    assessment = db.scalar(
        select(Assessment)
        .options(selectinload(Assessment.questions))
        .where(Assessment.id == submission.assessment_id)
    )
    assert assessment is not None

    if not submission.evaluations:
        # Ensure evaluation rows exist even if teacher skipped directly to evaluate
        for q in assessment.questions:
            db.add(
                QuestionEvaluation(
                    submission_id=submission.id,
                    question_id=q.id,
                    extracted_answer="",
                    max_marks=q.max_marks,
                )
            )
        db.flush()
        submission = _load_submission(db, submission_id)

    questions_by_id = {q.id: q for q in assessment.questions}
    total_suggested = 0.0

    for ev in submission.evaluations:
        q = questions_by_id.get(ev.question_id)
        if q is None:
            continue
        result = evaluate_question_answer(
            extracted_answer=ev.extracted_answer,
            max_marks=q.max_marks,
            expected_concepts=q.expected_concepts,
            rubric_criteria=q.rubric_criteria,
            reference_answer=q.reference_answer,
            ocr_confidence=submission.ocr_confidence,
        )
        ev.recognized_concepts = result.recognized_concepts
        ev.missing_concepts = result.missing_concepts
        ev.suggested_marks = result.suggested_marks
        ev.explanation = result.explanation
        ev.feedback = result.feedback
        ev.confidence = result.confidence
        ev.review_warning = result.review_warning
        ev.is_approved = False
        total_suggested += result.suggested_marks

    submission.total_suggested_marks = round(total_suggested, 2)
    submission.ocr_status = "ai_evaluated"
    # AI marks are NEVER auto-published
    submission.is_published = False

    db.add(
        GradingAuditLog(
            submission_id=submission.id,
            actor_id=current_user.id,
            action="ai_evaluated",
            new_marks=submission.total_suggested_marks,
            note="AI rubric evaluation completed; awaiting teacher approval.",
        )
    )
    db.commit()
    return SubmissionOut.model_validate(_load_submission(db, submission.id))


@router.post("/submissions/{submission_id}/approve", response_model=SubmissionOut)
def approve_and_publish_submission(
    submission_id: str,
    payload: SubmissionApprovalRequest,
    current_user: User = Depends(require_roles(UserRole.TEACHER, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> SubmissionOut:
    """Apply teacher mark approvals/corrections, record audit trail, and optionally publish."""
    submission = _load_submission(db, submission_id)
    assessment = db.get(Assessment, submission.assessment_id)
    assert assessment is not None

    evals_by_qid = {ev.question_id: ev for ev in submission.evaluations}
    for item in payload.approvals:
        ev = evals_by_qid.get(item.question_id)
        if ev is None:
            continue
        if item.approved_marks > ev.max_marks:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Approved marks ({item.approved_marks}) exceed max marks ({ev.max_marks}).",
            )
        prev = ev.approved_marks if ev.approved_marks is not None else ev.suggested_marks
        ev.approved_marks = item.approved_marks
        ev.teacher_comment = item.teacher_comment
        ev.is_approved = True

        if abs(prev - item.approved_marks) > 1e-6:
            db.add(
                GradingAuditLog(
                    submission_id=submission.id,
                    question_evaluation_id=ev.id,
                    actor_id=current_user.id,
                    action="teacher_edited",
                    previous_marks=prev,
                    new_marks=item.approved_marks,
                    note=item.teacher_comment or "Teacher adjusted suggested marks.",
                )
            )

    total_approved = sum(
        (ev.approved_marks if ev.approved_marks is not None else ev.suggested_marks)
        for ev in submission.evaluations
    )
    submission.total_approved_marks = round(total_approved, 2)
    submission.approved_by = current_user.id
    submission.approved_at = datetime.now(timezone.utc)
    submission.ocr_status = "published" if payload.publish else "approved"
    submission.is_published = payload.publish

    db.add(
        GradingAuditLog(
            submission_id=submission.id,
            actor_id=current_user.id,
            action="published" if payload.publish else "teacher_approved",
            new_marks=submission.total_approved_marks,
            note="Teacher approved marks." + (" Published to student record." if payload.publish else ""),
        )
    )

    if payload.publish:
        existing_rec = db.scalar(
            select(AcademicRecord).where(AcademicRecord.submission_id == submission.id)
        )
        if existing_rec is None:
            db.add(
                AcademicRecord(
                    student_id=submission.student_id,
                    student_name=submission.student_name,
                    assessment_id=assessment.id,
                    submission_id=submission.id,
                    subject=assessment.subject,
                    assessment_title=assessment.title,
                    score=submission.total_approved_marks,
                    max_score=assessment.total_marks,
                )
            )
        else:
            existing_rec.score = submission.total_approved_marks
            existing_rec.max_score = assessment.total_marks

    db.commit()
    return SubmissionOut.model_validate(_load_submission(db, submission.id))


@router.get("/submissions/{submission_id}", response_model=SubmissionOut)
def get_submission_detail(
    submission_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SubmissionOut:
    submission = _load_submission(db, submission_id)
    if current_user.role == UserRole.STUDENT:
        if not submission.is_published or submission.student_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Unpublished or unauthorized submission.",
            )
    return SubmissionOut.model_validate(submission)


@router.get("/student/records", response_model=list[AcademicRecordOut])
def get_student_academic_records(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AcademicRecordOut]:
    """Retrieve teacher-approved published academic records."""
    query = select(AcademicRecord).order_by(AcademicRecord.published_at.desc())
    if current_user.role == UserRole.STUDENT:
        query = query.where(
            (AcademicRecord.student_id == current_user.id)
            | (AcademicRecord.student_name == current_user.full_name)
        )
    rows = db.scalars(query).all()
    return [AcademicRecordOut.model_validate(r) for r in rows]


@router.post("/benchmark", response_model=BenchmarkResponse)
def evaluate_reference_benchmark(
    payload: BenchmarkRequest,
    _teacher: User = Depends(require_roles(UserRole.TEACHER, UserRole.ADMIN)),
) -> BenchmarkResponse:
    """Measure OCR CER, MAE, and human-grade agreement on provided reference samples."""
    return run_grading_benchmark(payload.samples, payload.tolerance_marks)

