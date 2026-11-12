from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ToolTrace(BaseModel):
    tool_name: str
    arguments: dict
    summary: str
    result_preview: str


class AgentChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    language: str = "en"


class AgentChatResponse(BaseModel):
    agent_name: str
    agent_role: str
    response_text: str
    tool_calls: list[ToolTrace]
    source_references: list[dict]
    suggested_prompts: list[str]
    voice_ready_text: str
    timestamp: datetime


class AgentInteractionOut(BaseModel):
    id: str
    agent_type: str
    user_message: str
    assistant_response: str
    tool_calls: list[dict]
    source_references: list[dict]
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

