import React from "react";
import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function AssessmentsScreen() {
  return (
    <ModuleScaffold
      allowedRoles={["student", "teacher"]}
      title="Assessments"
      subtitle="Manage subjective exams, question rubrics, and approved evaluation results."
      badge="Assessments"
      icon="clipboard-check-outline"
      highlights={[
        {
          title: "Rubric-Aligned Subjective Questions",
          detail: "Tracks expected concepts, maximum marks, and partial-credit explanations.",
        },
        {
          title: "Teacher-Approved Results",
          detail: "AI-suggested marks remain provisional until reviewed and published by faculty.",
        },
      ]}
    />
  );
}
