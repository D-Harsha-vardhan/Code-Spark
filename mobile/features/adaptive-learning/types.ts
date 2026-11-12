export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  description?: string | null;
}

export interface ConceptMastery {
  concept_id: string;
  name: string;
  subject_code: string;
  mastery_score: number;
  status: "weak" | "developing" | "mastered" | string;
  difficulty_level: string;
  prerequisites: string[];
}

export interface RecommendedLesson {
  id: string;
  concept_id: string;
  title: string;
  estimated_minutes: number;
  subject: string;
  reason: string;
}

export interface LearningDashboard {
  overall_mastery: number;
  mastery_status: string;
  weak_topics: ConceptMastery[];
  knowledge_graph: ConceptMastery[];
  recommended_lessons: RecommendedLesson[];
  enrolled_subjects: SubjectItem[];
}

export interface LessonDetail {
  id: string;
  concept_id: string;
  subject_id: string;
  title: string;
  summary: string;
  content: string;
  language: string;
  estimated_minutes: number;
  audio_url?: string | null;
  source_references: { title: string; snippet: string; score: number }[];
}

export interface AdaptiveQuizData {
  id: string;
  concept_id: string;
  concept_name: string;
  difficulty: string;
  question_text: string;
  options: string[];
  language: string;
}

export interface QuizSubmitResult {
  is_correct: boolean;
  correct_option_index: number;
  selected_option_index: number;
  explanation: string;
  previous_mastery: number;
  new_mastery: number;
  mastery_status: string;
}
