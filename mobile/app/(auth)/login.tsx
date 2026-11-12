import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { TextInput } from "react-native-paper";
import { useRouter } from "expo-router";

import { AppButton, AppCard, ScreenContainer, StatusBadge } from "@/components";
import { loginUser } from "@/features/authentication/authApi";
import { useAuthStore } from "@/store/useAuthStore";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

const DEMO_ACCOUNTS = [
  { label: "Student", email: "student@edunexus.demo" },
  { label: "Teacher", email: "teacher@edunexus.demo" },
  { label: "Counselor", email: "counselor@edunexus.demo" },
  { label: "Admin", email: "admin@edunexus.demo" },
];

export default function LoginScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await loginUser({ email: email.trim(), password });
      await setSession(res.access_token, res.user);
      router.replace("/(app)/home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in.");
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
        <Text style={[styles.title, { color: palette.textPrimary }]}>Welcome Back</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Sign in to access your role-specific EduNexus workspace.
        </Text>
      </View>

      <AppCard style={styles.formCard}>
        <TextInput
          label="Email Address"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          mode="outlined"
        />
        <TextInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          mode="outlined"
          right={
            <TextInput.Icon
              icon={showPassword ? "eye-off" : "eye"}
              onPress={() => setShowPassword((v) => !v)}
            />
          }
        />

        {error ? <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text> : null}

        <AppButton
          label="Sign In"
          onPress={handleLogin}
          loading={loading}
          disabled={loading}
          icon="login"
        />

        <View style={styles.linksRow}>
          <TouchableOpacity onPress={() => router.push("/(auth)/forgot-password")}>
            <Text style={[styles.linkText, { color: palette.primary }]}>Forgot Password?</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/(auth)/register")}>
            <Text style={[styles.linkText, { color: palette.primary }]}>Create Account</Text>
          </TouchableOpacity>
        </View>
      </AppCard>

      <AppCard elevated style={styles.demoCard}>
        <View style={styles.demoHeader}>
          <Text style={[styles.demoTitle, { color: palette.textPrimary }]}>
            Seeded Demo Accounts (Dev)
          </Text>
          <StatusBadge label="Demo" tone="warning" />
        </View>
        <Text style={[styles.demoHint, { color: palette.textSecondary }]}>
          Tap a role below to prefill demo credentials (password: DemoPass123!).
        </Text>
        <View style={styles.demoRow}>
          {DEMO_ACCOUNTS.map((acct) => (
            <AppButton
              key={acct.email}
              label={acct.label}
              variant="outline"
              onPress={() => {
                setEmail(acct.email);
                setPassword("DemoPass123!");
              }}
              style={styles.demoBtn}
            />
          ))}
        </View>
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
    lineHeight: 20,
  },
  formCard: {
    gap: spacing.md,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "600",
  },
  linksRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.xs,
  },
  linkText: {
    fontSize: 13,
    fontWeight: "600",
  },
  demoCard: {
    gap: spacing.sm,
  },
  demoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  demoTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  demoHint: {
    fontSize: 12,
    lineHeight: 18,
  },
  demoRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  demoBtn: {
    flexGrow: 1,
  },
});

