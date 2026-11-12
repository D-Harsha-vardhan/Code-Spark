"""Add agent interactions history table

Revision ID: 0006_ai_agents_history
Revises: 0005_dropout_prediction
Create Date: 2026-11-12 11:50:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0006_ai_agents_history"
down_revision: Union[str, Sequence[str], None] = "0005_dropout_prediction"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "agent_interactions",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("agent_type", sa.String(length=40), nullable=False),
        sa.Column("user_message", sa.Text(), nullable=False),
        sa.Column("assistant_response", sa.Text(), nullable=False),
        sa.Column("tool_calls", sa.JSON(), nullable=False),
        sa.Column("source_references", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_agent_interactions_user_id"), "agent_interactions", ["user_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_agent_interactions_user_id"), table_name="agent_interactions")
    op.drop_table("agent_interactions")

