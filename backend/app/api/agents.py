from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.orchestrator import dispatch_agent_chat
from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.agents import AgentInteraction
from app.models.user import User, UserRole
from app.schemas.agents import AgentChatRequest, AgentChatResponse, AgentInteractionOut

router = APIRouter(prefix="/agents", tags=["Specialized AI Agents"])


@router.post("/chat", response_model=AgentChatResponse)
def chat_with_agent(
    payload: AgentChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AgentChatResponse:
    """Interact with the role-authorized specialized tool-using agent."""
    return dispatch_agent_chat(
        user=current_user,
        message=payload.message.strip(),
        language=payload.language,
        db=db,
    )


@router.get("/history", response_model=list[AgentInteractionOut])
def get_agent_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AgentInteractionOut]:
    """Retrieve user's previous agent interactions with tool logs."""
    rows = db.scalars(
        select(AgentInteraction)
        .where(AgentInteraction.user_id == current_user.id)
        .order_by(AgentInteraction.created_at.desc())
        .limit(20)
    ).all()
    return [AgentInteractionOut.model_validate(r) for r in rows]


@router.get("/suggested-prompts", response_model=list[str])
def get_suggested_prompts(current_user: User = Depends(get_current_user)) -> list[str]:
    """Return initial suggested prompts based on the authenticated role."""
    if current_user.role == UserRole.STUDENT:
        return [
            "What are my weak concepts?",
            "Explain memoization in Dynamic Programming",
            "Give me an adaptive practice quiz",
            "Find upcoming student hackathons",
        ]
    if current_user.role == UserRole.TEACHER:
        return [
            "Help me draft a rubric for CS301 Exam",
            "Check OCR confidence on student sheets",
            "Explain how partial credit was calculated",
        ]
    # Counselor / Admin
    return [
        "Explain retention risk drivers for Aarav Kumar",
        "Show cohort risk distribution",
        "Compare retention model evaluation metrics",
    ]

