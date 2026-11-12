"""Add intelligent subjective grading tables

Revision ID: 0003_intelligent_grading
Revises: 0002_auth_profile_notifications
Create Date: 2026-11-12 11:10:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0003_intelligent_grading"
down_revision: Union[str, Sequence[str], None] = "0002_auth_profile_notifications"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "assessments",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("teacher_id", sa.String(length=36), nullable=False),
        sa.Column("class_code", sa.String(length=40), nullable=False),
        sa.Column("subject", sa.String(length=120), nullable=False),
        sa.Column("title", sa.String(length=180), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("total_marks", sa.Float(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["teacher_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_assessments_teacher_id"), "assessments", ["teacher_id"], unique=False)

    op.create_table(
        "assessment_questions",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("assessment_id", sa.String(length=36), nullable=False),
        sa.Column("question_number", sa.Integer(), nullable=False),
        sa.Column("prompt", sa.Text(), nullable=False),
        sa.Column("max_marks", sa.Float(), nullable=False),
        sa.Column("expected_concepts", sa.JSON(), nullable=False),
        sa.Column("rubric_criteria", sa.JSON(), nullable=False),
        sa.Column("reference_answer", sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(["assessment_id"], ["assessments.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_assessment_questions_assessment_id"), "assessment_questions", ["assessment_id"], unique=False)

    op.create_table(
        "answer_submissions",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("assessment_id", sa.String(length=36), nullable=False),
        sa.Column("student_id", sa.String(length=36), nullable=True),
        sa.Column("student_name", sa.String(length=120), nullable=False),
        sa.Column("file_name", sa.String(length=255), nullable=False),
        sa.Column("file_type", sa.String(length=60), nullable=False),
        sa.Column("storage_path", sa.String(length=500), nullable=False),
        sa.Column("ocr_status", sa.String(length=32), nullable=False, server_default="uploaded"),
        sa.Column("raw_ocr_text", sa.Text(), nullable=True),
        sa.Column("ocr_confidence", sa.Float(), nullable=True),
        sa.Column("ocr_engine", sa.String(length=64), nullable=True),
        sa.Column("total_suggested_marks", sa.Float(), nullable=True),
        sa.Column("total_approved_marks", sa.Float(), nullable=True),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("approved_by", sa.String(length=36), nullable=True),
        sa.Column("approved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["assessment_id"], ["assessments.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_answer_submissions_assessment_id"), "answer_submissions", ["assessment_id"], unique=False)
    op.create_index(op.f("ix_answer_submissions_student_id"), "answer_submissions", ["student_id"], unique=False)

    op.create_table(
        "question_evaluations",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("submission_id", sa.String(length=36), nullable=False),
        sa.Column("question_id", sa.String(length=36), nullable=False),
        sa.Column("extracted_answer", sa.Text(), nullable=False),
        sa.Column("recognized_concepts", sa.JSON(), nullable=False),
        sa.Column("missing_concepts", sa.JSON(), nullable=False),
        sa.Column("suggested_marks", sa.Float(), nullable=False),
        sa.Column("approved_marks", sa.Float(), nullable=True),
        sa.Column("max_marks", sa.Float(), nullable=False),
        sa.Column("explanation", sa.Text(), nullable=False),
        sa.Column("feedback", sa.Text(), nullable=False),
        sa.Column("confidence", sa.Float(), nullable=False),
        sa.Column("review_warning", sa.Text(), nullable=True),
        sa.Column("teacher_comment", sa.Text(), nullable=True),
        sa.Column("is_approved", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.ForeignKeyConstraint(["question_id"], ["assessment_questions.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["submission_id"], ["answer_submissions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_question_evaluations_question_id"), "question_evaluations", ["question_id"], unique=False)
    op.create_index(op.f("ix_question_evaluations_submission_id"), "question_evaluations", ["submission_id"], unique=False)

    op.create_table(
        "grading_audit_logs",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("submission_id", sa.String(length=36), nullable=False),
        sa.Column("question_evaluation_id", sa.String(length=36), nullable=True),
        sa.Column("actor_id", sa.String(length=36), nullable=False),
        sa.Column("action", sa.String(length=40), nullable=False),
        sa.Column("previous_marks", sa.Float(), nullable=True),
        sa.Column("new_marks", sa.Float(), nullable=True),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["submission_id"], ["answer_submissions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_grading_audit_logs_submission_id"), "grading_audit_logs", ["submission_id"], unique=False)

    op.create_table(
        "academic_records",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("student_id", sa.String(length=36), nullable=True),
        sa.Column("student_name", sa.String(length=120), nullable=False),
        sa.Column("assessment_id", sa.String(length=36), nullable=False),
        sa.Column("submission_id", sa.String(length=36), nullable=False),
        sa.Column("subject", sa.String(length=120), nullable=False),
        sa.Column("assessment_title", sa.String(length=180), nullable=False),
        sa.Column("score", sa.Float(), nullable=False),
        sa.Column("max_score", sa.Float(), nullable=False),
        sa.Column("published_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["assessment_id"], ["assessments.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_id"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["submission_id"], ["answer_submissions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("submission_id"),
    )
    op.create_index(op.f("ix_academic_records_student_id"), "academic_records", ["student_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_academic_records_student_id"), table_name="academic_records")
    op.drop_table("academic_records")
    op.drop_index(op.f("ix_grading_audit_logs_submission_id"), table_name="grading_audit_logs")
    op.drop_table("grading_audit_logs")
    op.drop_index(op.f("ix_question_evaluations_submission_id"), table_name="question_evaluations")
    op.drop_index(op.f("ix_question_evaluations_question_id"), table_name="question_evaluations")
    op.drop_table("question_evaluations")
    op.drop_index(op.f("ix_answer_submissions_student_id"), table_name="answer_submissions")
    op.drop_index(op.f("ix_answer_submissions_assessment_id"), table_name="answer_submissions")
    op.drop_table("answer_submissions")
    op.drop_index(op.f("ix_assessment_questions_assessment_id"), table_name="assessment_questions")
    op.drop_table("assessment_questions")
    op.drop_index(op.f("ix_assessments_teacher_id"), table_name="assessments")
    op.drop_table("assessments")

