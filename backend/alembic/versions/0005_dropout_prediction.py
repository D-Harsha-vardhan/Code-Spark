"""Add early dropout prediction and intervention tables

Revision ID: 0005_dropout_prediction
Revises: 0004_adaptive_learning
Create Date: 2026-11-12 11:40:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0005_dropout_prediction"
down_revision: Union[str, Sequence[str], None] = "0004_adaptive_learning"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "student_academic_profiles",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("student_id", sa.String(length=36), nullable=True),
        sa.Column("student_name", sa.String(length=120), nullable=False),
        sa.Column("cohort", sa.String(length=60), nullable=False, server_default="CSE-2026"),
        sa.Column("attendance_rate", sa.Float(), nullable=False, server_default="0.85"),
        sa.Column("average_assessment_score", sa.Float(), nullable=False, server_default="0.72"),
        sa.Column("previous_gpa", sa.Float(), nullable=False, server_default="7.5"),
        sa.Column("submission_timeliness_rate", sa.Float(), nullable=False, server_default="0.80"),
        sa.Column("lms_logins_per_week", sa.Float(), nullable=False, server_default="6.0"),
        sa.Column("learning_activity_hours", sa.Float(), nullable=False, server_default="8.0"),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["student_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("student_id"),
    )

    op.create_table(
        "dropout_prediction_records",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("profile_id", sa.String(length=36), nullable=False),
        sa.Column("model_name", sa.String(length=60), nullable=False, server_default="RandomForest-SHAP"),
        sa.Column("risk_category", sa.String(length=20), nullable=False),
        sa.Column("risk_probability", sa.Float(), nullable=False),
        sa.Column("main_factors", sa.JSON(), nullable=False),
        sa.Column("shap_contributors", sa.JSON(), nullable=False),
        sa.Column("suggested_intervention", sa.Text(), nullable=False),
        sa.Column("is_synthetic_demonstration", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["profile_id"], ["student_academic_profiles.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_dropout_prediction_records_profile_id"), "dropout_prediction_records", ["profile_id"], unique=False)

    op.create_table(
        "intervention_plans",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("student_profile_id", sa.String(length=36), nullable=False),
        sa.Column("counselor_id", sa.String(length=36), nullable=False),
        sa.Column("priority", sa.String(length=20), nullable=False, server_default="Moderate"),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False, server_default="scheduled"),
        sa.Column("scheduled_date", sa.String(length=30), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["counselor_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_profile_id"], ["student_academic_profiles.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_intervention_plans_student_profile_id"), "intervention_plans", ["student_profile_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_intervention_plans_student_profile_id"), table_name="intervention_plans")
    op.drop_table("intervention_plans")
    op.drop_index(op.f("ix_dropout_prediction_records_profile_id"), table_name="dropout_prediction_records")
    op.drop_table("dropout_prediction_records")
    op.drop_table("student_academic_profiles")

