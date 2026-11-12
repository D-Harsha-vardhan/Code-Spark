import React from "react";
import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function ClassesScreen() {
  return (
    <ModuleScaffold
      allowedRoles={["teacher"]}
      title="My Classes"
      subtitle="View assigned courses, enrolled student cohorts, and mastery trends."
      badge="Teacher"
      icon="google-classroom"
      highlights={[
        {
          title: "Cohort Mastery Summaries",
          detail: "Monitor concept-level class performance across recent assessments.",
        },
        {
          title: "Curriculum Materials",
          detail: "Upload approved syllabus PDFs for RAG-grounded student explanations.",
        },
      ]}
    />
  );
}

