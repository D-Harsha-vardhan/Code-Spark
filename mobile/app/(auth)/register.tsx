import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { TextInput } from "react-native-paper";
import { useRouter } from "expo-router";

import { AppButton, AppCard, ScreenContainer } from "@/components";
import { registerUser } from "@/features/authentication/authApi";
import type { UserRole } from "@/features/authentication/types";
import { useAuthStore } from "@/store/useAuthStore";
import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: "student", label: "Student" },
  { value: "teacher", label: "Teacher" },
  { value: "counselor", label: "Counselor" },
  { value: "admin", label: "Admin" },
];

const LANG_OPTIONS = [
  { value: "en", label: "English" },
  { value: "kn", label: "Kannada" },
  { value: "hi", label: "Hindi" },
];

export default function RegisterScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [institution, setInstitution] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [language, setLanguage] = useState("en");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async () => {
    setError(null);
    if (!fullName.trim() || !email.trim() || password.length < 8) {
      setError("Enter full name, valid email, and a password of at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      const res = await registerUser({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role,
        institution: institution.trim() || undefined,
        preferred_language: language,
      });
      await setSession(res.access_token, res.user, res.verification_notice ?? null);
      router.replace("/(auth)/verify-otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: palette.primary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: palette.textPrimary }]}>Create Account</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Select your role and set up your EduNexus profile.
        </Text>
      </View>

      <AppCard style={styles.card}>
        <Text style={[styles.sectionLabel, { color: palette.textPrimary }]}>Account Role</Text>
        <View style={styles.chipWrap}>
          {ROLE_OPTIONS.map((opt) => {
            const active = role === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                onPress={() => setRole(opt.value)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? palette.primary : palette.surfaceElevated,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text
                  style={[styles.chipText, { color: active ? "#FFFFFF" : palette.textPrimary }]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TextInput label="Full Name" value={fullName} onChangeText={setFullName} mode="outlined" />
        <TextInput
          label="Email Address"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          mode="outlined"
        />
        <TextInput
          label="Password (min 8 chars)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          mode="outlined"
        />
        <TextInput
          label="Institution / School (Optional)"
          value={institution}
          onChangeText={setInstitution}
          mode="outlined"
        />

        <Text style={[styles.sectionLabel, { color: palette.textPrimary }]}>
          Preferred Language
        </Text>
        <View style={styles.chipWrap}>
          {LANG_OPTIONS.map((opt) => {
            const active = language === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                onPress={() => setLanguage(opt.value)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? palette.primary : palette.surfaceElevated,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text
                  style={[styles.chipText, { color: active ? "#FFFFFF" : palette.textPrimary }]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {error ? <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text> : null}

        <AppButton
          label="Create Account & Continue"
          onPress={handleRegister}
          loading={loading}
          disabled={loading}
          icon="account-check-outline"
        />
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.xs,
  },
  backLink: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 14,
  },
  card: {
    gap: spacing.md,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  errorText: {
    fontSize: 13,
    fontWeight: "600",
  },
});

