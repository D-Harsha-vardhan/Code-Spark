export const env = {
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://10.0.2.2:8000",
  appEnv: process.env.EXPO_PUBLIC_APP_ENV ?? "development",
} as const;

