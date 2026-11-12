import { apiRequest } from "@/services/api";
import { AgentChatResponse, AgentInteractionHistoryItem } from "./types";

export async function sendAgentChatMessage(
  message: string,
  language: string = "en"
): Promise<AgentChatResponse> {
  return apiRequest<AgentChatResponse>("/api/v1/agents/chat", {
    method: "POST",
    body: JSON.stringify({ message, language }),
  });
}

export async function fetchAgentHistory(): Promise<AgentInteractionHistoryItem[]> {
  return apiRequest<AgentInteractionHistoryItem[]>("/api/v1/agents/history");
}

export async function fetchSuggestedPrompts(): Promise<string[]> {
  return apiRequest<string[]>("/api/v1/agents/suggested-prompts");
}
