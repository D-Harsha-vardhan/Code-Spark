export interface ToolTraceItem {
  tool_name: string;
  arguments: Record<string, any>;
  summary: string;
  result_preview: string;
}

export interface SourceReferenceItem {
  chunk_id?: string;
  title?: string;
  score?: number;
  snippet?: string;
}

export interface AgentChatMessage {
  id: string;
  sender: "user" | "agent";
  text: string;
  agent_name?: string;
  agent_role?: string;
  tool_calls?: ToolTraceItem[];
  source_references?: SourceReferenceItem[];
  suggested_prompts?: string[];
  voice_ready_text?: string;
  timestamp: string;
}

export interface AgentChatResponse {
  agent_name: string;
  agent_role: string;
  response_text: string;
  tool_calls: ToolTraceItem[];
  source_references: SourceReferenceItem[];
  suggested_prompts: string[];
  voice_ready_text: string;
  timestamp: string;
}

export interface AgentInteractionHistoryItem {
  id: string;
  agent_type: string;
  user_message: string;
  assistant_response: string;
  tool_calls: ToolTraceItem[];
  source_references: SourceReferenceItem[];
  created_at: string;
}
