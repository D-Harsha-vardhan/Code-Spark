import React from "react";
import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function RiskMonitoringScreen() {
  return (
    <ModuleScaffold
      allowedRoles={["counselor"]}
      title="Risk Monitoring"
      subtitle="Explainable early dropout prediction with SHAP feature attribution."
      badge="Counselor • PS3"
      icon="shield-alert-outline"
      highlights={[
        {
          title: "SHAP Explainability",
          detail: "Inspect positive and negative contributors behind every risk score.",
        },
        {
          title: "Probabilistic Guidance",
          detail: "Model outputs support human outreach and are never treated as certain outcomes.",
        },
      ]}
    />
  );
}

