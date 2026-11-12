import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class StudentAcademicProfile(Base):
    __tablename__ = "student_academic_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    student_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), unique=True, nullable=True)
    student_name: Mapped[str] = mapped_column(String(120), nullable=False)
    cohort: Mapped[str] = mapped_column(String(60), default="CSE-2026", nullable=False)
    attendance_rate: Mapped[float] = mapped_column(Float, default=0.85, nullable=False)
    average_assessment_score: Mapped[float] = mapped_column(Float, default=0.72, nullable=False)
    previous_gpa: Mapped[float] = mapped_column(Float, default=7.5, nullable=False)
    submission_timeliness_rate: Mapped[float] = mapped_column(Float, default=0.80, nullable=False)
    lms_logins_per_week: Mapped[float] = mapped_column(Float, default=6.0, nullable=False)
    learning_activity_hours: Mapped[float] = mapped_column(Float, default=8.0, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    predictions: Mapped[list["DropoutPredictionRecord"]] = relationship(back_populates="profile", cascade="all, delete-orphan")
    interventions: Mapped[list["InterventionPlan"]] = relationship(back_populates="student_profile", cascade="all, delete-orphan")


class DropoutPredictionRecord(Base):
    __tablename__ = "dropout_prediction_records"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    profile_id: Mapped[str] = mapped_column(String(36), ForeignKey("student_academic_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    model_name: Mapped[str] = mapped_column(String(60), default="RandomForest-SHAP", nullable=False)
    risk_category: Mapped[str] = mapped_column(String(20), nullable=False)  # High, Moderate, Low
    risk_probability: Mapped[float] = mapped_column(Float, nullable=False)
    main_factors: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    shap_contributors: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    suggested_intervention: Mapped[str] = mapped_column(Text, nullable=False)
    is_synthetic_demonstration: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    profile: Mapped[StudentAcademicProfile] = relationship(back_populates="predictions")


class InterventionPlan(Base):
    __tablename__ = "intervention_plans"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    student_profile_id: Mapped[str] = mapped_column(String(36), ForeignKey("student_academic_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    counselor_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    priority: Mapped[str] = mapped_column(String(20), default="Moderate", nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="scheduled", nullable=False)  # scheduled, in_progress, completed
    scheduled_date: Mapped[str | None] = mapped_column(String(30), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    student_profile: Mapped[StudentAcademicProfile] = relationship(back_populates="interventions")

