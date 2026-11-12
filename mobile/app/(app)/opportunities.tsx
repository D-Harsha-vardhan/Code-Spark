import React from "react";
import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function OpportunitiesScreen() {
  return (
    <ModuleScaffold
      allowedRoles={["student"]}
      title="Opportunity Hub"
      subtitle="Hackathons, technical workshops, research papers, and student–faculty matching."
      badge="CampusConnect"
      icon="compass-outline"
      highlights={[
        {
          title: "Hackathons & Workshops",
          detail: "Filter opportunities by domain, eligibility, and upcoming deadlines.",
        },
        {
          title: "Research & Faculty Matching",
          detail: "Discover publications and collaborate with aligned faculty mentors.",
        },
      ]}
    />
  );
}

