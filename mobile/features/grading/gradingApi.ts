import { apiRequest, apiUpload } from "@/services/api";
import type {
  AcademicRecord,
  AnswerSubmission,
  Assessment,
  BenchmarkResponse,
} from "./types";

export async function listAssessments(): Promise<Assessment[]> {
  return apiRequest<Assessment[]>("/api/v1/grading/assessments");
}

export async function getAssessment(id: string): Promise<Assessment> {
  return apiRequest<Assessment>(`/api/v1/grading/assessments/${id}`);
}

export async function createAssessment(payload: {
  class_code: string;
  subject: string;
  title: string;
  description?: string;
  questions: {
    question_number: number;
    prompt: string;
    max_marks: number;
    expected_concepts: string[];
    rubric_criteria: { criterion: string; max_points: number; keywords: string[] }[];
    reference_answer?: string;
  }[];
}): Promise<Assessment> {
  return apiRequest<Assessment>("/api/v1/grading/assessments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listAssessmentSubmissions(
  assessmentId: string
): Promise<AnswerSubmission[]> {
  return apiRequest<AnswerSubmission[]>(
    `/api/v1/grading/assessments/${assessmentId}/submissions`
  );
}

export async function uploadAnswerSheet(
  assessmentId: string,
  studentName: string,
  studentEmail: string | undefined,
  file: { uri: string; name: string; type: string }
): Promise<AnswerSubmission> {
  const formData = new FormData();
  formData.append("student_name", studentName);
  if (studentEmail?.trim()) {
    formData.append("student_email", studentEmail.trim());
  }
  formData.append("file", {
    uri: file.uri,
    name: file.name,
    type: file.type,
  } as unknown as Blob);

  return apiUpload<AnswerSubmission>(
    `/api/v1/grading/assessments/${assessmentId}/submissions`,
    formData
  );
}

export async function getSubmission(submissionId: string): Promise<AnswerSubmission> {
  return apiRequest<AnswerSubmission>(`/api/v1/grading/submissions/${submissionId}`);
}

export async function processSubmissionOcr(submissionId: string): Promise<AnswerSubmission> {
  return apiRequest<AnswerSubmission>(`/api/v1/grading/submissions/${submissionId}/process-ocr`, {
    method: "POST",
  });
}

export async function updateExtractedAnswers(
  submissionId: string,
  answers: { question_id: string; extracted_answer: string }[]
): Promise<AnswerSubmission> {
  return apiRequest<AnswerSubmission>(
    `/api/v1/grading/submissions/${submissionId}/extracted-answers`,
    {
      method: "PATCH",
      body: JSON.stringify({ answers }),
    }
  );
}

export async function evaluateSubmission(submissionId: string): Promise<AnswerSubmission> {
  return apiRequest<AnswerSubmission>(`/api/v1/grading/submissions/${submissionId}/evaluate`, {
    method: "POST",
  });
}

export async function approveSubmission(
  submissionId: string,
  approvals: { question_id: string; approved_marks: number; teacher_comment?: string }[],
  publish: boolean
): Promise<AnswerSubmission> {
  return apiRequest<AnswerSubmission>(`/api/v1/grading/submissions/${submissionId}/approve`, {
    method: "POST",
    body: JSON.stringify({ approvals, publish }),
  });
}

export async function fetchStudentRecords(): Promise<AcademicRecord[]> {
  return apiRequest<AcademicRecord[]>("/api/v1/grading/student/records");
}

export async function runGradingBenchmark(payload: {
  tolerance_marks: number;
  samples: {
    question_number: number;
    reference_ocr_text?: string;
    predicted_ocr_text?: string;
    student_answer: string;
    reference_answer?: string;
    expected_concepts: string[];
    max_marks: number;
    human_marks: number;
  }[];
}): Promise<BenchmarkResponse> {
  return apiRequest<BenchmarkResponse>("/api/v1/grading/benchmark", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

