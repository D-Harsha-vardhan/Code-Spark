from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.user import UserRole


class UserPublic(BaseModel):
    """Public user profile returned to the mobile app."""

    id: str
    email: EmailStr
    full_name: str
    role: UserRole
    institution: str | None = None
    department: str | None = None
    bio: str | None = None
    preferred_language: str
    is_active: bool
    is_verified: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=120)
    role: UserRole = UserRole.STUDENT
    institution: str | None = Field(default=None, max_length=160)
    department: str | None = Field(default=None, max_length=120)
    preferred_language: str = Field(default="en", max_length=16)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic
    verification_notice: str | None = None


class VerifyOtpRequest(BaseModel):
    email: EmailStr
    otp_code: str = Field(min_length=4, max_length=12)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp_code: str = Field(min_length=4, max_length=12)
    new_password: str = Field(min_length=8, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    institution: str | None = Field(default=None, max_length=160)
    department: str | None = Field(default=None, max_length=120)
    bio: str | None = Field(default=None, max_length=500)
    preferred_language: str | None = Field(default=None, max_length=16)


class MessageResponse(BaseModel):
    message: str
    dev_otp_preview: str | None = None


class NotificationOut(BaseModel):
    id: str
    title: str
    body: str
    category: str
    is_read: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

