from sqlalchemy import inspect, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import engine
from app.core.security import hash_password
from app.models.user import Notification, User, UserRole

DEMO_USERS = [
    {
        "email": "student@edunexus.demo",
        "full_name": "Ananya Rao",
        "role": UserRole.STUDENT,
        "institution": "EduNexus Institute of Technology",
        "department": "Computer Science",
        "bio": "B.Tech CSE undergraduate exploring Algorithms and Applied ML.",
        "preferred_language": "en",
    },
    {
        "email": "teacher@edunexus.demo",
        "full_name": "Prof. Vikram Menon",
        "role": UserRole.TEACHER,
        "institution": "EduNexus Institute of Technology",
        "department": "Computer Science",
        "bio": "Faculty lead for Algorithms and Machine Learning.",
        "preferred_language": "en",
    },
    {
        "email": "counselor@edunexus.demo",
        "full_name": "Dr. Kavita Iyer",
        "role": UserRole.COUNSELOR,
        "institution": "EduNexus Institute of Technology",
        "department": "Student Success Office",
        "bio": "Academic retention and student wellbeing advisor.",
        "preferred_language": "en",
    },
    {
        "email": "admin@edunexus.demo",
        "full_name": "Siddharth Verma",
        "role": UserRole.ADMIN,
        "institution": "EduNexus Institute of Technology",
        "department": "Academic Administration",
        "bio": "Platform & curriculum administrator.",
        "preferred_language": "en",
    },
]


def seed_demo_accounts(db: Session) -> None:
    """Seed clearly labelled demo accounts in development mode when absent."""
    settings = get_settings()
    if settings.app_env != "development":
        return

    inspector = inspect(engine)
    if not inspector.has_table("users"):
        return

    for entry in DEMO_USERS:
        existing = db.scalar(select(User).where(User.email == entry["email"]))
        if existing is None:
            user = User(
                email=entry["email"],
                full_name=entry["full_name"],
                hashed_password=hash_password("DemoPass123!"),
                role=entry["role"],
                institution=entry["institution"],
                department=entry["department"],
                bio=entry["bio"],
                preferred_language=entry["preferred_language"],
                is_active=True,
                is_verified=True,
            )
            db.add(user)
            db.flush()
            if inspector.has_table("notifications"):
                db.add(
                    Notification(
                        user_id=user.id,
                        title=f"Demo {entry['role'].value.title()} Account Active",
                        body="Signed in with a clearly labelled demonstration account for local testing.",
                        category="demo",
                    )
                )
    db.commit()

