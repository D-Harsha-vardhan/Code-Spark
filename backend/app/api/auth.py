import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import Notification, User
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

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _generate_otp() -> str:
    return f"{secrets.randbelow(900000) + 100000}"


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    """Register a new EduNexus account and issue an initial OTP + JWT token."""
    existing = db.scalar(select(User).where(User.email == payload.email.lower()))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    otp = _generate_otp()
    user = User(
        email=payload.email.lower(),
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
        role=payload.role,
        institution=payload.institution.strip() if payload.institution else None,
        department=payload.department.strip() if payload.department else None,
        preferred_language=payload.preferred_language,
        otp_code=otp,
        otp_expires_at=datetime.now(timezone.utc) + timedelta(minutes=15),
        is_verified=False,
    )
    db.add(user)
    db.flush()

    db.add(
        Notification(
            user_id=user.id,
            title="Welcome to EduNexus",
            body=f"Your {user.role.value} workspace is ready. Complete your profile to personalize recommendations.",
            category="onboarding",
        )
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id, role=user.role.value)
    settings = get_settings()
    notice = (
        f"Development mode OTP preview: {otp}"
        if settings.app_env == "development"
        else "Verification OTP generated."
    )

    return AuthResponse(
        access_token=token,
        user=UserPublic.model_validate(user),
        verification_notice=notice,
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    """Authenticate an existing user with email and password."""
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is deactivated.",
        )

    token = create_access_token(subject=user.id, role=user.role.value)
    return AuthResponse(access_token=token, user=UserPublic.model_validate(user))


@router.post("/verify-otp", response_model=UserPublic)
def verify_otp(payload: VerifyOtpRequest, db: Session = Depends(get_db)) -> UserPublic:
    """Verify an account using the 6-digit OTP code."""
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found.")

    if not user.otp_code or user.otp_code != payload.otp_code.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid OTP code.")

    if user.otp_expires_at is not None:
        expires = user.otp_expires_at
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires < datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="OTP code has expired. Request a new code.",
            )

    user.is_verified = True
    user.otp_code = None
    user.otp_expires_at = None
    db.commit()
    db.refresh(user)
    return UserPublic.model_validate(user)


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Issue a password reset OTP for an existing account."""
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    settings = get_settings()
    if user is None:
        return MessageResponse(
            message="If an account matches this email, a reset OTP has been generated."
        )

    otp = _generate_otp()
    user.otp_code = otp
    user.otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)
    db.commit()

    return MessageResponse(
        message="Password reset OTP generated.",
        dev_otp_preview=otp if settings.app_env == "development" else None,
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Reset a user's password after verifying the OTP."""
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if user is None or not user.otp_code or user.otp_code != payload.otp_code.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid email or OTP code.",
        )

    if user.otp_expires_at is not None:
        expires = user.otp_expires_at
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires < datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="OTP code has expired.",
            )

    user.hashed_password = hash_password(payload.new_password)
    user.otp_code = None
    user.otp_expires_at = None
    db.commit()
    return MessageResponse(message="Password updated successfully.")


@router.get("/me", response_model=UserPublic)
def get_me(current_user: User = Depends(get_current_user)) -> UserPublic:
    """Return the authenticated user's profile."""
    return UserPublic.model_validate(current_user)


@router.patch("/me", response_model=UserPublic)
def update_me(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserPublic:
    """Update the authenticated user's profile fields."""
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.institution is not None:
        current_user.institution = payload.institution.strip() or None
    if payload.department is not None:
        current_user.department = payload.department.strip() or None
    if payload.bio is not None:
        current_user.bio = payload.bio.strip() or None
    if payload.preferred_language is not None:
        current_user.preferred_language = payload.preferred_language.strip()

    db.commit()
    db.refresh(current_user)
    return UserPublic.model_validate(current_user)


@router.get("/notifications", response_model=list[NotificationOut])
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[NotificationOut]:
    """List notifications belonging to the authenticated user."""
    rows = db.scalars(
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
    ).all()
    return [NotificationOut.model_validate(row) for row in rows]


@router.post("/notifications/{notification_id}/read", response_model=NotificationOut)
def mark_notification_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NotificationOut:
    """Mark one of the current user's notifications as read."""
    notif = db.get(Notification, notification_id)
    if notif is None or notif.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return NotificationOut.model_validate(notif)

