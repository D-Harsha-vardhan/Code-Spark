import React from "react";
import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function InterventionsScreen() {
  return (
    <ModuleScaffold
      allowedRoles={["counselor"]}
      title="Interventions"
      subtitle="Create outreach plans, assign follow-up tasks, and track intervention outcomes."
      badge="Counselor"
      icon="clipboard-pulse-outline"
      highlights={[
        {
          title: "Follow-up Task Queue",
          detail: "Track scheduled advisor check-ins, tutoring referrals, and outcome notes.",
        },
      ]}
    />
  );
}

