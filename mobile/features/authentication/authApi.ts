import { apiRequest } from "@/services/api";
import type { AuthResponse, NotificationItem, UserProfile, UserRole } from "./types";

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
  institution?: string;
  department?: string;
  preferred_language?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ProfileUpdatePayload {
  full_name?: string;
  institution?: string;
  department?: string;
  bio?: string;
  preferred_language?: string;
}

export async function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
    skipAuth: true,
  });
}

export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
    skipAuth: true,
  });
}

export async function verifyOtpCode(email: string, otp_code: string): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify({ email, otp_code }),
    skipAuth: true,
  });
}

export async function requestPasswordReset(
  email: string
): Promise<{ message: string; dev_otp_preview?: string | null }> {
  return apiRequest("/api/v1/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
    skipAuth: true,
  });
}

export async function confirmPasswordReset(
  email: string,
  otp_code: string,
  new_password: string
): Promise<{ message: string }> {
  return apiRequest("/api/v1/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ email, otp_code, new_password }),
    skipAuth: true,
  });
}

export async function fetchCurrentUser(): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/auth/me");
}

export async function updateCurrentUser(payload: ProfileUpdatePayload): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/auth/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function fetchNotifications(): Promise<NotificationItem[]> {
  return apiRequest<NotificationItem[]>("/api/v1/auth/notifications");
}

export async function markNotificationRead(id: string): Promise<NotificationItem> {
  return apiRequest<NotificationItem>(`/api/v1/auth/notifications/${id}/read`, {
    method: "POST",
  });
}

export async function fetchDashboardSummary(): Promise<Record<string, any>> {
  return apiRequest<Record<string, any>>("/api/v1/dashboard/summary");
}

export async function fetchAdminUsers(): Promise<UserProfile[]> {
  return apiRequest<UserProfile[]>("/api/v1/dashboard/admin/users");
}

