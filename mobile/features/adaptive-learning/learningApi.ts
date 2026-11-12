import { apiRequest } from "@/services/api";
import type {
  AdaptiveQuizData,
  LearningDashboard,
  LessonDetail,
  QuizSubmitResult,
  SubjectItem,
} from "./types";

export async function fetchLearningDashboard(): Promise<LearningDashboard> {
  return apiRequest<LearningDashboard>("/api/v1/learning/dashboard");
}

export async function fetchSubjects(): Promise<SubjectItem[]> {
  return apiRequest<SubjectItem[]>("/api/v1/learning/subjects");
}

export async function fetchLesson(lessonId: string, lang = "en"): Promise<LessonDetail> {
  return apiRequest<LessonDetail>(`/api/v1/learning/lessons/${lessonId}?lang=${lang}`);
}

export async function fetchAdaptiveQuiz(conceptId: string, lang = "en"): Promise<AdaptiveQuizData> {
  return apiRequest<AdaptiveQuizData>(`/api/v1/learning/quiz/${conceptId}?lang=${lang}`);
}

export async function submitQuizAnswer(
  quizId: string,
  selectedOption: number,
  language = "en"
): Promise<QuizSubmitResult> {
  return apiRequest<QuizSubmitResult>("/api/v1/learning/quiz/submit", {
    method: "POST",
    body: JSON.stringify({ quiz_id: quizId, selected_option: selectedOption, language }),
  });
}

export async function syncOfflineSubmissions(
  submissions: {
    concept_id: string;
    quiz_id: string;
    selected_option: number;
    is_correct: boolean;
    submitted_at: string;
  }[]
): Promise<{ synced_count: number; message: string }> {
  return apiRequest("/api/v1/learning/offline-sync", {
    method: "POST",
    body: JSON.stringify({ submissions }),
  });
}

export async function queryCurriculumRag(
  query: string,
  subjectId?: string
): Promise<{ query: string; grounded_explanation: string; sources: any[] }> {
  return apiRequest("/api/v1/learning/curriculum/rag", {
    method: "POST",
    body: JSON.stringify({ query, subject_id: subjectId, top_k: 3 }),
  });
}

