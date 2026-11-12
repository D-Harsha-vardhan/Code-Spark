from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.core.database import get_db
from app.models.user import User, UserRole
from app.schemas.auth import UserPublic

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary")
def get_role_dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Return role-scoped dashboard overview data.

    Items marked with `data_source: "demo"` are clearly labelled demonstration
    records until module-specific database entries are created by the user.
    """
    role = current_user.role

    if role == UserRole.STUDENT:
        return {
            "role": role.value,
            "data_source": "demo",
            "welcome_title": f"Welcome back, {current_user.full_name.split()[0]}",
            "metrics": [
                {"label": "Overall Mastery", "value": "74%", "progress": 0.74},
                {"label": "Weekly Streak", "value": "6 days", "progress": 0.85},
                {"label": "Lessons Completed", "value": "14 / 20", "progress": 0.7},
            ],
            "weak_concepts": [
                {"topic": "Dynamic Programming", "subject": "Algorithms", "mastery": 0.42},
                {"topic": "Eigenvalues & Eigenvectors", "subject": "Linear Algebra", "mastery": 0.51},
                {"topic": "Backpropagation Gradients", "subject": "Machine Learning", "mastery": 0.56},
            ],
            "upcoming_assessments": [
                {"title": "CS301 Mid-Term Subjective Exam", "due": "In 3 days", "subject": "Algorithms"},
                {"title": "ML204 Neural Foundations Quiz", "due": "In 6 days", "subject": "Machine Learning"},
            ],
            "recommended_learning": [
                {"title": "Memoization vs Tabulation Walkthrough", "duration": "12 min", "language": "en"},
                {"title": "Visualizing Matrix Transformations", "duration": "15 min", "language": "en"},
            ],
            "upcoming_opportunities": [
                {"title": "CodeSpark National AI Hackathon", "type": "Hackathon", "deadline": "Demo Entry"},
                {"title": "Applied RAG Systems Workshop", "type": "Workshop", "deadline": "Demo Entry"},
            ],
        }

    if role == UserRole.TEACHER:
        return {
            "role": role.value,
            "data_source": "demo",
            "welcome_title": f"Instructor Hub • {current_user.full_name}",
            "assigned_classes": [
                {"code": "CS301", "name": "Design & Analysis of Algorithms", "students": 64},
                {"code": "ML204", "name": "Foundations of Machine Learning", "students": 52},
            ],
            "total_enrolled_students": 116,
            "pending_grading_tasks": 18,
            "assessment_summaries": [
                {"title": "CS301 Unit 2 Subjective Sheet", "submitted": 58, "approved": 40},
                {"title": "ML204 Regression Derivations", "submitted": 49, "approved": 49},
            ],
            "students_requiring_attention": [
                {"name": "Aarav K.", "course": "CS301", "note": "Missed 2 quizzes & low recursion mastery"},
                {"name": "Meera S.", "course": "ML204", "note": "Needs feedback on partial-credit Q3"},
            ],
        }

    if role == UserRole.COUNSELOR:
        return {
            "role": role.value,
            "data_source": "demo",
            "welcome_title": f"Student Success • {current_user.full_name}",
            "risk_distribution": {"high": 6, "moderate": 14, "low": 96},
            "priority_students": [
                {
                    "student_name": "Aarav K.",
                    "risk_category": "High",
                    "primary_factor": "Attendance drop (62%) & missed 3 assignments",
                },
                {
                    "student_name": "Riya N.",
                    "risk_category": "Moderate",
                    "primary_factor": "Declining LMS engagement over 14 days",
                },
            ],
            "pending_interventions": 5,
            "followups_due_today": 3,
        }

    # ADMIN
    role_counts = dict(
        db.execute(select(User.role, func.count(User.id)).group_by(User.role)).all()
    )
    return {
        "role": role.value,
        "data_source": "live_counts_with_demo_metrics",
        "welcome_title": f"Institution Overview • {current_user.institution or 'EduNexus Campus'}",
        "registered_users_by_role": {r.value: int(role_counts.get(r, 0)) for r in UserRole},
        "active_courses_demo": 12,
        "average_mastery_demo": 0.76,
        "retention_rate_demo": 0.92,
    }


@router.get("/admin/users", response_model=list[UserPublic])
def list_users_for_admin(
    _admin: User = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> list[UserPublic]:
    """List all registered accounts (Admin role only)."""
    users = db.scalars(select(User).order_by(User.created_at.desc())).all()
    return [UserPublic.model_validate(u) for u in users]

