from pydantic import BaseModel, ConfigDict, Field


class SubjectOut(BaseModel):
    id: str
    code: str
    name: str
    description: str | None = None
    model_config = ConfigDict(from_attributes=True)


class ConceptMasteryItem(BaseModel):
    concept_id: str
    name: str
    subject_code: str
    mastery_score: float
    status: str
    difficulty_level: str
    prerequisites: list[str] = Field(default_factory=list)


class LearningDashboardResponse(BaseModel):
    overall_mastery: float
    mastery_status: str
    weak_topics: list[ConceptMasteryItem]
    knowledge_graph: list[dict]
    recommended_lessons: list[dict]
    enrolled_subjects: list[SubjectOut]


class LessonOut(BaseModel):
    id: str
    concept_id: str
    subject_id: str
    title: str
    summary: str
    content: str
    language: str
    estimated_minutes: int
    audio_url: str | None = None
    source_references: list[dict] = Field(default_factory=list)


class AdaptiveQuizOut(BaseModel):
    id: str
    concept_id: str
    concept_name: str
    difficulty: str
    question_text: str
    options: list[str]
    language: str


class QuizSubmitRequest(BaseModel):
    quiz_id: str
    selected_option: int = Field(ge=0, le=3)
    language: str = "en"


class QuizResultResponse(BaseModel):
    is_correct: bool
    correct_option_index: int
    selected_option_index: int
    explanation: str
    previous_mastery: float
    new_mastery: float
    mastery_status: str


class OfflineSyncItem(BaseModel):
    concept_id: str
    quiz_id: str
    selected_option: int
    is_correct: bool
    submitted_at: str


class OfflineSyncRequest(BaseModel):
    submissions: list[OfflineSyncItem] = Field(default_factory=list)


class OfflineSyncResponse(BaseModel):
    synced_count: int
    updated_masteries: list[dict]
    message: str


class CurriculumRagQuery(BaseModel):
    query: str
    subject_id: str | None = None
    top_k: int = 3


class CurriculumRagResponse(BaseModel):
    query: str
    grounded_explanation: str
    sources: list[dict]

