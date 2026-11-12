"""SQLAlchemy models for EduNexus."""

from app.models.grading import (
    AcademicRecord,
    AnswerSubmission,
    Assessment,
    AssessmentQuestion,
    GradingAuditLog,
    QuestionEvaluation,
)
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
from app.models.user import Notification, User, UserRole

__all__ = [
    "AcademicRecord",
    "AdaptiveQuiz",
    "AnswerSubmission",
    "Assessment",
    "AssessmentQuestion",
    "Concept",
    "ConceptPrerequisite",
    "CurriculumChunk",
    "CurriculumDocument",
    "GradingAuditLog",
    "Lesson",
    "Notification",
    "QuestionEvaluation",
    "QuizSubmission",
    "StudentMastery",
    "Subject",
    "User",
    "UserRole",
]
