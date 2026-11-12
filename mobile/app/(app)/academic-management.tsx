import React from "react";
import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function AcademicManagementScreen() {
  return (
    <ModuleScaffold
      allowedRoles={["admin"]}
      title="Academic Management"
      subtitle="Manage courses, approved curriculum documents, and faculty assignments."
      badge="Admin"
      icon="school-outline"
      highlights={[
        {
          title: "Approved Curriculum Repository",
          detail: "Upload and index syllabus material used by the Adaptive Learning RAG engine.",
        },
      ]}
    />
  );
}

