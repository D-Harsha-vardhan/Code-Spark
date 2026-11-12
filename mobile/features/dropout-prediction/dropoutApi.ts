import { apiRequest } from "@/services/api";
import type {
  CohortRiskOverview,
  InterventionPlanItem,
  ModelEvaluationComparison,
  PredictionResult,
} from "./types";

export async function fetchCohortOverview(): Promise<CohortRiskOverview> {
  return apiRequest<CohortRiskOverview>("/api/v1/dropout/cohort");
}

export async function fetchStudentRiskExplanation(profileId: string): Promise<PredictionResult> {
  return apiRequest<PredictionResult>(`/api/v1/dropout/student/${profileId}`);
}

export async function fetchModelEvaluation(): Promise<ModelEvaluationComparison> {
  return apiRequest<ModelEvaluationComparison>("/api/v1/dropout/model-evaluation");
}

export async function fetchInterventions(): Promise<InterventionPlanItem[]> {
  return apiRequest<InterventionPlanItem[]>("/api/v1/dropout/interventions");
}

export async function createIntervention(payload: {
  student_profile_id: string;
  priority: string;
  title: string;
  description: string;
  scheduled_date?: string;
  notes?: string;
}): Promise<InterventionPlanItem> {
  return apiRequest<InterventionPlanItem>("/api/v1/dropout/interventions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateIntervention(
  planId: string,
  payload: { status?: string; notes?: string; scheduled_date?: string }
): Promise<InterventionPlanItem> {
  return apiRequest<InterventionPlanItem>(`/api/v1/dropout/interventions/${planId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

