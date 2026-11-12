import React from "react";
import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function LearnScreen() {
  return (
    <ModuleScaffold
      allowedRoles={["student"]}
      title="Adaptive Learning"
      subtitle="Personalized mastery pathways, weak-topic remediation, and offline lessons."
      badge="Student • PS1"
      icon="book-open-variant"
      highlights={[
        {
          title: "Dynamic Concept Pathways",
          detail: "Identifies prerequisite gaps and adapts practice difficulty.",
        },
        {
          title: "Curriculum RAG & Multilingual Audio",
          detail: "Supports English, Kannada, and Hindi with SQLite offline lesson caching.",
        },
      ]}
    />
  );
}

