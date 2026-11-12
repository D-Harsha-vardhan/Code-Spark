"""Pydantic schemas for request and response payloads."""

from app.schemas.auth import (
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    NotificationOut,
    ProfileUpdateRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserPublic,
    VerifyOtpRequest,
)
from app.schemas.grading import (
    AcademicRecordOut,
    AssessmentCreate,
    AssessmentOut,
    BenchmarkRequest,
    BenchmarkResponse,
    SubmissionApprovalRequest,
    SubmissionOut,
)
from app.schemas.health import HealthResponse

__all__ = [
    "AuthResponse",
    "ForgotPasswordRequest",
    "HealthResponse",
    "LoginRequest",
    "MessageResponse",
    "NotificationOut",
    "ProfileUpdateRequest",
    "RegisterRequest",
    "ResetPasswordRequest",
    "UserPublic",
    "VerifyOtpRequest",
]
