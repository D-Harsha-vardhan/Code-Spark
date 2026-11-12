import React from "react";
import { ModuleScaffold } from "@/components/ModuleScaffold";
import { useAuthStore } from "@/store/useAuthStore";

export default function AiAssistantScreen() {
  const role = useAuthStore((s) => s.user?.role ?? "student");
  const agentName =
    role === "teacher"
      ? "Assessment & Grading Agent"
      : role === "counselor"
        ? "Student Success Agent"
        : "Student Learning Agent";

  return (
    <ModuleScaffold
      allowedRoles={["student", "teacher", "counselor"]}
      title={agentName}
      subtitle="Role-authorized tool-using AI assistant with source citations and tool traces."
      badge={`Agent • ${role.toUpperCase()}`}
      icon="robot-outline"
      highlights={[
        {
          title: "Tool-Using Orchestration",
          detail: "Connects to RAG curriculum retrieval, grading workflows, or SHAP risk tools.",
        },
        {
          title: "Voice & Multilingual Interaction",
          detail: "Supports ElevenLabs server-mediated audio playback and text fallback.",
        },
      ]}
    />
  );
}

