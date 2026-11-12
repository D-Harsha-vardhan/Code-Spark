export interface RubricCriterion {
  criterion: string;
  max_points: number;
  keywords: string[];
}

export interface AssessmentQuestion {
  id: string;
  question_number: number;
  prompt: string;
  max_marks: number;
  expected_concepts: string[];
  rubric_criteria: RubricCriterion[];
  reference_answer?: string | null;
}

export interface Assessment {
  id: string;
  teacher_id: string;
  class_code: string;
  subject: string;
  title: string;
  description?: string | null;
  total_marks: number;
  created_at: string;
  questions: AssessmentQuestion[];
}

export interface QuestionEvaluation {
  id: string;
  question_id: string;
  extracted_answer: string;
  recognized_concepts: string[];
  missing_concepts: string[];
  suggested_marks: number;
  approved_marks?: number | null;
  max_marks: number;
  explanation: string;
  feedback: string;
  confidence: number;
  review_warning?: string | null;
  teacher_comment?: string | null;
  is_approved: boolean;
}

export interface AuditLog {
  id: string;
  question_evaluation_id?: string | null;
  actor_id: string;
  action: string;
  previous_marks?: number | null;
  new_marks?: number | null;
  note?: string | null;
  created_at: string;
}

export interface AnswerSubmission {
  id: string;
  assessment_id: string;
  student_id?: string | null;
  student_name: string;
  file_name: string;
  file_type: string;
  ocr_status: string;
  raw_ocr_text?: string | null;
  ocr_confidence?: number | null;
  ocr_engine?: string | null;
  total_suggested_marks?: number | null;
  total_approved_marks?: number | null;
  is_published: boolean;
  approved_at?: string | null;
  created_at: string;
  evaluations: QuestionEvaluation[];
  audit_logs: AuditLog[];
}

export interface AcademicRecord {
  id: string;
  student_id?: string | null;
  student_name: string;
  assessment_id: string;
  submission_id: string;
  subject: string;
  assessment_title: string;
  score: number;
  max_score: number;
  published_at: string;
}

export interface BenchmarkResponse {
  sample_count: number;
  mean_absolute_grading_error: number;
  human_agreement_rate: number;
  ocr_character_error_rate?: number | null;
  question_results: {
    question_number: number;
    human_marks: number;
    suggested_marks: number;
    absolute_error: number;
    within_tolerance: boolean;
    ocr_cer?: number | null;
  }[];
}

