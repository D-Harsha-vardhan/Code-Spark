from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.learning import (
    AdaptiveQuiz,
    Concept,
    ConceptPrerequisite,
    CurriculumChunk,
    CurriculumDocument,
    Lesson,
    QuizSubmission,
    StudentMastery,
    Subject,
)
from app.models.user import User

SEED_SUBJECTS = [
    {
        "code": "CS301",
        "name": "Design & Analysis of Algorithms",
        "description": "Foundational algorithms, dynamic programming, and complexity.",
        "concepts": [
            {
                "name": "Recursion & Divide and Conquer",
                "slug": "recursion",
                "difficulty_level": "beginner",
                "order_index": 1,
                "lesson": {
                    "title": "Recursion Foundations",
                    "summary": "Base cases, recursive calls, and stack frames.",
                    "en": "Recursion is a technique where a function solves a problem by calling a smaller instance of itself. Every recursive solution requires a base case and a reduction step.",
                    "kn": "ಪುನರಾವರ್ತನೆಯು (Recursion) ಒಂದು ಸಮಸ್ಯೆಯನ್ನು ತನ್ನದೇ ಚಿಕ್ಕ ರೂಪಕ್ಕೆ ಕರೆದು ಪರಿಹರಿಸುವ ತಂತ್ರವಾಗಿದೆ. ಇದಕ್ಕೆ ಬೇಸ್ ಕೇಸ್ ಅತ್ಯಗತ್ಯ.",
                    "hi": "पुनरावर्तन (Recursion) एक ऐसी तकनीक है जहाँ एक फ़ंक्शन समस्या को सुलझाने के लिए खुद को कॉल करता है। इसके लिए बेस केस आवश्यक है।",
                },
                "quiz": {
                    "difficulty": "beginner",
                    "question_text": "What is the primary role of a base case in recursion?",
                    "options": [
                        "To prevent infinite stack overflow",
                        "To double the execution speed",
                        "To allocate more heap memory",
                        "To convert recursion into a thread",
                    ],
                    "correct": 0,
                    "explanation_en": "A base case provides the termination condition that stops further recursive calls.",
                    "explanation_kn": "ಬೇಸ್ ಕೇಸ್ ಮುಂದಿನ ಕರೆಗಳನ್ನು ನಿಲ್ಲಿಸುವ ಅಂತ್ಯದ ಸ್ಥಿತಿಯನ್ನು ಒದಗಿಸುತ್ತದೆ.",
                    "explanation_hi": "बेस केस समाप्ति की स्थिति प्रदान करता है जो आगे के कॉल्स को रोकता है।",
                },
            },
            {
                "name": "Dynamic Programming",
                "slug": "dynamic-programming",
                "difficulty_level": "intermediate",
                "order_index": 2,
                "prerequisites": ["recursion"],
                "lesson": {
                    "title": "Dynamic Programming & Memoization",
                    "summary": "Overlapping subproblems and optimal substructure.",
                    "en": "Dynamic Programming solves complex problems by breaking them down into overlapping subproblems, storing intermediate results via memoization or tabulation.",
                    "kn": "ಡೈನಾಮಿಕ್ ಪ್ರೋಗ್ರಾಮಿಂಗ್ ಮರುಕಳಿಸುವ ಉಪ-ಸಮಸ್ಯೆಗಳ ಫಲಿತಾಂಶವನ್ನು ಸಂಗ್ರಹಿಸಿ ತ್ವರಿತವಾಗಿ ಪರಿಹರಿಸುತ್ತದೆ.",
                    "hi": "डायनामिक प्रोग्रामिंग ओवरलैपिंग सब-प्रॉब्लम्स के परिणामों को स्टोर करके दक्षता से हल करता है।",
                },
                "quiz": {
                    "difficulty": "intermediate",
                    "question_text": "What distinguishes memoization from tabulation?",
                    "options": [
                        "Memoization is top-down recursive caching; tabulation is bottom-up iterative",
                        "Tabulation uses more stack memory than memoization",
                        "Memoization only applies to graphs",
                        "There is no practical difference",
                    ],
                    "correct": 0,
                    "explanation_en": "Memoization caches top-down recursive results, whereas tabulation iteratively fills a table bottom-up.",
                    "explanation_kn": "ಮೆಮೊಯೈಸೇಶನ್ ಟಾಪ್-ಡೌನ್ ಸಂಗ್ರಹವಾಗಿದ್ದು, ಟ್ಯಾಬುಲೇಷನ್ ಬಾಟಮ್-ಅಪ್ ಟೇಬಲ್ ತುಂಬುತ್ತದೆ.",
                    "explanation_hi": "मेमोइज़ेशन टॉप-डाउन कैशिंग है, जबकि टेबुलेशन बॉटम-अप टेबल भरता है।",
                },
            },
        ],
    },
    {
        "code": "ML204",
        "name": "Foundations of Machine Learning",
        "description": "Supervised learning, linear models, and neural representations.",
        "concepts": [
            {
                "name": "Gradient Descent Optimization",
                "slug": "gradient-descent",
                "difficulty_level": "intermediate",
                "order_index": 1,
                "lesson": {
                    "title": "Gradient Descent Principles",
                    "summary": "Loss surfaces, learning rates, and gradient updates.",
                    "en": "Gradient descent minimizes an empirical loss function by iteratively moving parameters in the direction of steepest descent.",
                    "kn": "ಗ್ರೇಡಿಯಂಟ್ ಡಿಸೆಂಟ್ ನಷ್ಟವನ್ನು ಕನಿಷ್ಠಗೊಳಿಸಲು ನಿಯತಾಂಕಗಳನ್ನು ಸರಿಹೊಂದಿಸುತ್ತದೆ.",
                    "hi": "ग्रेडिएंट डिसेंट लॉस फ़ंक्शन को न्यूनतम करने के लिए पैरामीटर अपडेट करता है।",
                },
                "quiz": {
                    "difficulty": "intermediate",
                    "question_text": "What happens when the learning rate in gradient descent is excessively large?",
                    "options": [
                        "The loss may diverge and fail to converge",
                        "Training finishes in a single step",
                        "Overfitting is guaranteed to vanish",
                        "The gradient becomes zero instantly",
                    ],
                    "correct": 0,
                    "explanation_en": "An excessively high learning rate causes oscillations that can overshoot the local minimum and diverge.",
                    "explanation_kn": "ಹೆಚ್ಚಿನ ಲರ್ನಿಂಗ್ ರೇಟ್ ಕನ್ವರ್ಜೆನ್ಸ್ ಆಗುವುದನ್ನು ತಪ್ಪಿಸಿ ನಷ್ಟವನ್ನು ಹೆಚ್ಚಿಸಬಹುದು.",
                    "explanation_hi": "अत्यधिक उच्च लर्निंग रेट न्यूनतम मान को पार कर विचलन (divergence) पैदा कर सकता है।",
                },
            }
        ],
    },
]


def seed_adaptive_learning_catalog(db: Session) -> None:
    """Seed base subjects, concepts, lessons, quizzes, and curriculum chunks if empty."""
    if db.scalar(select(Subject.id).limit(1)):
        return

    slug_to_id: dict[str, str] = {}
    prereq_pairs: list[tuple[str, str]] = []

    for sub_data in SEED_SUBJECTS:
        subject = Subject(
            code=sub_data["code"],
            name=sub_data["name"],
            description=sub_data["description"],
        )
        db.add(subject)
        db.flush()

        doc = CurriculumDocument(
            subject_id=subject.id,
            title=f"{sub_data['name']} Approved Syllabus & Notes",
            source_type="syllabus_pdf",
            file_path=f"curriculum/{sub_data['code'].lower()}_syllabus.pdf",
            is_approved=True,
        )
        db.add(doc)
        db.flush()

        for c_data in sub_data["concepts"]:
            concept = Concept(
                subject_id=subject.id,
                name=c_data["name"],
                slug=c_data["slug"],
                difficulty_level=c_data["difficulty_level"],
                order_index=c_data["order_index"],
            )
            db.add(concept)
            db.flush()
            slug_to_id[c_data["slug"]] = concept.id

            for p_slug in c_data.get("prerequisites", []):
                prereq_pairs.append((c_data["slug"], p_slug))

            lesson_data = c_data["lesson"]
            lesson = Lesson(
                concept_id=concept.id,
                subject_id=subject.id,
                title=lesson_data["title"],
                summary=lesson_data["summary"],
                content_en=lesson_data["en"],
                content_kn=lesson_data["kn"],
                content_hi=lesson_data["hi"],
                estimated_minutes=10,
            )
            db.add(lesson)

            q_data = c_data["quiz"]
            quiz = AdaptiveQuiz(
                concept_id=concept.id,
                difficulty=q_data["difficulty"],
                question_text=q_data["question_text"],
                options=q_data["options"],
                correct_option_index=q_data["correct"],
                explanation_en=q_data["explanation_en"],
                explanation_kn=q_data["explanation_kn"],
                explanation_hi=q_data["explanation_hi"],
            )
            db.add(quiz)

            chunk = CurriculumChunk(
                document_id=doc.id,
                chunk_index=c_data["order_index"],
                title=f"{c_data['name']} Syllabus Core",
                content=lesson_data["en"] + " " + lesson_data["summary"],
                concepts_covered=[c_data["name"]],
                token_count=len(lesson_data["en"].split()),
            )
            db.add(chunk)

    for c_slug, p_slug in prereq_pairs:
        c_id = slug_to_id.get(c_slug)
        p_id = slug_to_id.get(p_slug)
        if c_id and p_id:
            db.add(ConceptPrerequisite(concept_id=c_id, prerequisite_id=p_id))

    db.commit()


def get_or_create_student_mastery(db: Session, student_id: str, concept_id: str) -> StudentMastery:
    m = db.scalar(
        select(StudentMastery).where(
            StudentMastery.student_id == student_id,
            StudentMastery.concept_id == concept_id,
        )
    )
    if m is None:
        m = StudentMastery(
            student_id=student_id,
            concept_id=concept_id,
            mastery_score=0.5,
            status="developing",
        )
        db.add(m)
        db.flush()
    return m


def update_mastery_from_quiz(
    db: Session,
    student_id: str,
    concept_id: str,
    is_correct: bool,
) -> StudentMastery:
    m = get_or_create_student_mastery(db, student_id, concept_id)
    delta = 0.15 if is_correct else -0.08
    m.mastery_score = round(max(0.05, min(0.99, m.mastery_score + delta)), 3)
    m.quizzes_count += 1
    m.status = "mastered" if m.mastery_score >= 0.75 else "weak" if m.mastery_score < 0.55 else "developing"
    m.last_evaluated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(m)
    return m


def get_student_learning_overview(db: Session, student: User) -> dict:
    seed_adaptive_learning_catalog(db)
    concepts = db.scalars(select(Concept).order_by(Concept.order_index)).all()
    subjects = db.scalars(select(Subject)).all()

    mastery_map: dict[str, StudentMastery] = {
        m.concept_id: m
        for m in db.scalars(select(StudentMastery).where(StudentMastery.student_id == student.id)).all()
    }

    weak_topics = []
    knowledge_graph = []
    recommended_lessons = []
    total_score = 0.0

    for c in concepts:
        m = mastery_map.get(c.id)
        score = m.mastery_score if m else 0.5
        status_val = m.status if m else "developing"
        total_score += score

        prereqs = db.scalars(
            select(Concept.name)
            .join(ConceptPrerequisite, ConceptPrerequisite.prerequisite_id == Concept.id)
            .where(ConceptPrerequisite.concept_id == c.id)
        ).all()

        item = {
            "concept_id": c.id,
            "name": c.name,
            "subject_code": c.subject.code if c.subject else "CS",
            "mastery_score": score,
            "status": status_val,
            "difficulty_level": c.difficulty_level,
            "prerequisites": list(prereqs),
        }
        knowledge_graph.append(item)

        if score < 0.55 or status_val == "weak":
            weak_topics.append(item)

        lesson = db.scalar(select(Lesson).where(Lesson.concept_id == c.id).limit(1))
        if lesson:
            recommended_lessons.append(
                {
                    "id": lesson.id,
                    "concept_id": c.id,
                    "title": lesson.title,
                    "estimated_minutes": lesson.estimated_minutes,
                    "subject": c.subject.code if c.subject else "CS",
                    "reason": "Prerequisite weak topic remediation" if score < 0.55 else "Next in pathway",
                }
            )

    avg_mastery = round(total_score / len(concepts), 2) if concepts else 0.5
    overall_status = "mastered" if avg_mastery >= 0.75 else "weak" if avg_mastery < 0.55 else "developing"

    return {
        "overall_mastery": avg_mastery,
        "mastery_status": overall_status,
        "weak_topics": weak_topics,
        "knowledge_graph": knowledge_graph,
        "recommended_lessons": recommended_lessons,
        "enrolled_subjects": subjects,
    }

