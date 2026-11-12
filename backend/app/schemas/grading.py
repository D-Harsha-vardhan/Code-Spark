from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class RubricCriterionIn(BaseModel):
    criterion: str = Field(min_length=2, max_length=200)
    max_points: float = Field(gt=0)
    keywords: list[str] = Field(default_factory=list)


class QuestionCreate(BaseModel):
    question_number: int = Field(ge=1)
    prompt: str = Field(min_length=3)
    max_marks: float = Field(gt=0)
    expected_concepts: list[str] = Field(default_factory=list)
    rubric_criteria: list[RubricCriterionIn] = Field(default_factory=list)
    reference_answer: str | None = None


class AssessmentCreate(BaseModel):
    class_code: str = Field(min_length=2, max_length=40)
    subject: str = Field(min_length=2, max_length=120)
    title: str = Field(min_length=3, max_length=180)
    description: str | None = None
    questions: list[QuestionCreate] = Field(min_length=1)


class QuestionOut(BaseModel):
    id: str
    question_number: int
    prompt: str
    max_marks: float
    expected_concepts: list[str]
    rubric_criteria: list[dict]
    reference_answer: str | None = None

    model_config = ConfigDict(from_attributes=True)


class AssessmentOut(BaseModel):
    id: str
    teacher_id: str
    class_code: str
    subject: str
    title: str
    description: str | None = None
    total_marks: float
    created_at: datetime
    questions: list[QuestionOut] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class QuestionEvaluationOut(BaseModel):
    id: str
    question_id: str
    extracted_answer: str
    recognized_concepts: list[str]
    missing_concepts: list[str]
    suggested_marks: float
    approved_marks: float | None = None
    max_marks: float
    explanation: str
    feedback: str
    confidence: float
    review_warning: str | None = None
    teacher_comment: str | None = None
    is_approved: bool

    model_config = ConfigDict(from_attributes=True)


class AuditLogOut(BaseModel):
    id: str
    question_evaluation_id: str | None = None
    actor_id: str
    action: str
    previous_marks: float | None = None
    new_marks: float | None = None
    note: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SubmissionOut(BaseModel):
    id: str
    assessment_id: str
    student_id: str | None = None
    student_name: str
    file_name: str
    file_type: str
    ocr_status: str
    raw_ocr_text: str | None = None
    ocr_confidence: float | None = None
    ocr_engine: str | None = None
    total_suggested_marks: float | None = None
    total_approved_marks: float | None = None
    is_published: bool
    approved_at: datetime | None = None
    created_at: datetime
    evaluations: list[QuestionEvaluationOut] = Field(default_factory=list)
    audit_logs: list[AuditLogOut] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class ExtractedAnswerPatchItem(BaseModel):
    question_id: str
    extracted_answer: str


class ExtractedAnswersUpdateRequest(BaseModel):
    raw_ocr_text: str | None = None
    answers: list[ExtractedAnswerPatchItem] = Field(default_factory=list)


class QuestionApprovalItem(BaseModel):
    question_id: str
    approved_marks: float = Field(ge=0)
    teacher_comment: str | None = None


class SubmissionApprovalRequest(BaseModel):
    approvals: list[QuestionApprovalItem]
    publish: bool = True


class AcademicRecordOut(BaseModel):
    id: str
    student_id: str | None = None
    student_name: str
    assessment_id: str
    submission_id: str
    subject: str
    assessment_title: str
    score: float
    max_score: float
    published_at: datetime

    model_config = ConfigDict(from_attributes=True)


class BenchmarkSampleIn(BaseModel):
    question_number: int
    reference_ocr_text: str | None = None
    predicted_ocr_text: str | None = None
    student_answer: str
    reference_answer: str | None = None
    expected_concepts: list[str] = Field(default_factory=list)
    max_marks: float = Field(gt=0)
    human_marks: float = Field(ge=0)


class BenchmarkRequest(BaseModel):
    samples: list[BenchmarkSampleIn] = Field(min_length=1)
    tolerance_marks: float = Field(default=0.5, ge=0)


class BenchmarkQuestionResult(BaseModel):
    question_number: int
    human_marks: float
    suggested_marks: float
    absolute_error: float
    within_tolerance: bool
    ocr_cer: float | None = None


class BenchmarkResponse(BaseModel):
    sample_count: int
    mean_absolute_grading_error: float
    human_agreement_rate: float
    ocr_character_error_rate: float | None = None
    question_results: list[BenchmarkQuestionResult]

