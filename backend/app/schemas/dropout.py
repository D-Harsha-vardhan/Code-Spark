from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class AcademicFeaturesIn(BaseModel):
    attendance_rate: float = Field(ge=0.0, le=1.0)
    average_assessment_score: float = Field(ge=0.0, le=1.0)
    previous_gpa: float = Field(ge=0.0, le=10.0)
    submission_timeliness_rate: float = Field(ge=0.0, le=1.0)
    lms_logins_per_week: float = Field(ge=0.0, le=50.0)
    learning_activity_hours: float = Field(ge=0.0, le=80.0)


class ShapContributor(BaseModel):
    feature: str
    value: float
    importance: float
    impact_direction: str  # increases_risk | decreases_risk
    description: str


class PredictionResult(BaseModel):
    model_name: str
    risk_category: str  # High | Moderate | Low
    risk_probability: float
    main_contributing_factors: list[str]
    positive_contributors: list[str]
    negative_contributors: list[str]
    shap_contributors: list[ShapContributor]
    suggested_intervention: str
    is_synthetic_demonstration: bool
    prediction_timestamp: datetime


class StudentRiskSummary(BaseModel):
    id: str
    student_name: str
    cohort: str
    attendance_rate: float
    average_assessment_score: float
    previous_gpa: float
    latest_risk_category: str
    latest_risk_probability: float
    primary_factor: str


class CohortRiskOverview(BaseModel):
    cohort_name: str
    total_students: int
    distribution: dict[str, int]
    students: list[StudentRiskSummary]
    data_source: str


class ModelMetric(BaseModel):
    model_name: str
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    roc_auc: float
    pr_auc: float


class ModelEvaluationComparison(BaseModel):
    dataset_name: str
    dataset_size: int
    data_label: str
    metrics: list[ModelMetric]


class InterventionCreate(BaseModel):
    student_profile_id: str
    priority: str = "Moderate"
    title: str = Field(min_length=3, max_length=160)
    description: str = Field(min_length=5)
    scheduled_date: str | None = None
    notes: str | None = None


class InterventionUpdate(BaseModel):
    status: str | None = None
    notes: str | None = None
    scheduled_date: str | None = None


class InterventionOut(BaseModel):
    id: str
    student_profile_id: str
    student_name: str
    counselor_id: str
    priority: str
    title: str
    description: str
    status: str
    scheduled_date: str | None = None
    notes: str | None = None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

