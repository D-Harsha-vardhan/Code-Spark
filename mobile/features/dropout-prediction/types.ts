export interface ShapContributor {
  feature: string;
  value: number;
  importance: number;
  impact_direction: "increases_risk" | "decreases_risk" | string;
  description: string;
}

export interface PredictionResult {
  model_name: string;
  risk_category: "High" | "Moderate" | "Low" | string;
  risk_probability: number;
  main_contributing_factors: string[];
  positive_contributors: string[];
  negative_contributors: string[];
  shap_contributors: ShapContributor[];
  suggested_intervention: string;
  is_synthetic_demonstration: boolean;
  prediction_timestamp: string;
}

export interface StudentRiskSummary {
  id: string;
  student_name: string;
  cohort: string;
  attendance_rate: number;
  average_assessment_score: number;
  previous_gpa: number;
  latest_risk_category: string;
  latest_risk_probability: number;
  primary_factor: string;
}

export interface CohortRiskOverview {
  cohort_name: string;
  total_students: number;
  distribution: { High: number; Moderate: number; Low: number } | Record<string, number>;
  students: StudentRiskSummary[];
  data_source: string;
}

export interface ModelMetric {
  model_name: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  pr_auc: number;
}

export interface ModelEvaluationComparison {
  dataset_name: string;
  dataset_size: number;
  data_label: string;
  metrics: ModelMetric[];
}

export interface InterventionPlanItem {
  id: string;
  student_profile_id: string;
  student_name: string;
  counselor_id: string;
  priority: string;
  title: string;
  description: string;
  status: "scheduled" | "in_progress" | "completed" | string;
  scheduled_date?: string | null;
  notes?: string | null;
  created_at: string;
}

