import re

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import app


def _make_test_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app)


def test_register_verify_login_profile_and_role_permissions() -> None:
    client = _make_test_client()
    try:
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": "student1@test.edu",
                "password": "Password123!",
                "full_name": "Kiran Patel",
                "role": "student",
                "institution": "Test University",
            },
        )
        assert reg.status_code == 201
        reg_data = reg.json()
        assert reg_data["user"]["role"] == "student"
        assert reg_data["user"]["is_verified"] is False
        otp_match = re.search(r"(\d{6})", reg_data["verification_notice"] or "")
        assert otp_match is not None
        otp_code = otp_match.group(1)

        verify = client.post(
            "/api/v1/auth/verify-otp",
            json={"email": "student1@test.edu", "otp_code": otp_code},
        )
        assert verify.status_code == 200
        assert verify.json()["is_verified"] is True

        login = client.post(
            "/api/v1/auth/login",
            json={"email": "student1@test.edu", "password": "Password123!"},
        )
        assert login.status_code == 200
        student_token = login.json()["access_token"]
        headers = {"Authorization": f"Bearer {student_token}"}

        patch = client.patch(
            "/api/v1/auth/me",
            headers=headers,
            json={"department": "AI & Data Science", "preferred_language": "kn"},
        )
        assert patch.status_code == 200
        assert patch.json()["department"] == "AI & Data Science"
        assert patch.json()["preferred_language"] == "kn"

        summary = client.get("/api/v1/dashboard/summary", headers=headers)
        assert summary.status_code == 200
        assert summary.json()["role"] == "student"

        # Student must be blocked from Admin endpoint
        forbidden = client.get("/api/v1/dashboard/admin/users", headers=headers)
        assert forbidden.status_code == 403

        # Admin account can access Admin endpoint
        admin_reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": "admin1@test.edu",
                "password": "Password123!",
                "full_name": "Admin Lead",
                "role": "admin",
            },
        )
        assert admin_reg.status_code == 201
        admin_token = admin_reg.json()["access_token"]
        admin_users = client.get(
            "/api/v1/dashboard/admin/users",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert admin_users.status_code == 200
        assert len(admin_users.json()) == 2
    finally:
        app.dependency_overrides.clear()


def test_forgot_and_reset_password() -> None:
    client = _make_test_client()
    try:
        client.post(
            "/api/v1/auth/register",
            json={
                "email": "teacher1@test.edu",
                "password": "OldPassword123!",
                "full_name": "Prof. Rao",
                "role": "teacher",
            },
        )
        forgot = client.post(
            "/api/v1/auth/forgot-password",
            json={"email": "teacher1@test.edu"},
        )
        assert forgot.status_code == 200
        otp = forgot.json()["dev_otp_preview"]
        assert otp is not None

        reset = client.post(
            "/api/v1/auth/reset-password",
            json={
                "email": "teacher1@test.edu",
                "otp_code": otp,
                "new_password": "NewPassword456!",
            },
        )
        assert reset.status_code == 200

        bad_login = client.post(
            "/api/v1/auth/login",
            json={"email": "teacher1@test.edu", "password": "OldPassword123!"},
        )
        assert bad_login.status_code == 401

        good_login = client.post(
            "/api/v1/auth/login",
            json={"email": "teacher1@test.edu", "password": "NewPassword456!"},
        )
        assert good_login.status_code == 200
    finally:
        app.dependency_overrides.clear()

