import React from "react";
import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function AnalyticsScreen() {
  return (
    <ModuleScaffold
      allowedRoles={["admin"]}
      title="Institutional Analytics"
      subtitle="Aggregate academic analytics, ML experiment tracking, and Databricks integration."
      badge="Admin"
      icon="chart-box-outline"
      highlights={[
        {
          title: "Databricks / Local Fallback Analytics",
          detail: "Privacy-preserving aggregate metrics and model evaluation comparisons.",
        },
      ]}
    />
  );
}

