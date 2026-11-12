import React from "react";
import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function GradingScreen() {
  return (
    <ModuleScaffold
      allowedRoles={["teacher"]}
      title="Intelligent Grading"
      subtitle="Upload handwritten or PDF answer sheets, inspect OCR, and approve partial credit."
      badge="Teacher • PS2"
      icon="file-document-edit-outline"
      highlights={[
        {
          title: "OCR & Answer Segmentation",
          detail: "Extracts handwritten student responses per question with confidence indicators.",
        },
        {
          title: "Human-in-the-Loop Audit Trail",
          detail: "Faculty review, edit, and approve every mark before publishing.",
        },
      ]}
    />
  );
}
