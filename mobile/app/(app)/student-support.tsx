import React from "react";
import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function StudentSupportScreen() {
  return (
    <ModuleScaffold
      allowedRoles={["counselor"]}
      title="Student Support"
      subtitle="Coordinate academic guidance, attendance outreach, and advisor notes."
      badge="Counselor"
      icon="account-heart-outline"
      highlights={[
        {
          title: "Supportive Case Management",
          detail: "Review authorized student academic history without automated penalties.",
        },
      ]}
    />
  );
}

