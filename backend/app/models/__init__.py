"""SQLAlchemy models for EduNexus."""

from app.models.agents import AgentInteraction
from app.models.dropout import DropoutPredictionRecord, InterventionPlan, StudentAcademicProfile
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
    "AgentInteraction",
    "AnswerSubmission",
    "Assessment",
    "AssessmentQuestion",
    "Concept",
    "ConceptPrerequisite",
    "CurriculumChunk",
    "CurriculumDocument",
    "DropoutPredictionRecord",
    "GradingAuditLog",
    "InterventionPlan",
    "Lesson",
    "Notification",
    "QuestionEvaluation",
    "QuizSubmission",
    "StudentAcademicProfile",
    "StudentMastery",
    "Subject",
    "User",
    "UserRole",
]
