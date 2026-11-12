import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { TextInput } from "react-native-paper";
import { useRouter } from "expo-router";

import { AppButton, AppCard, ScreenContainer } from "@/components";
import { confirmPasswordReset, requestPasswordReset } from "@/features/authentication/authApi";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function ForgotPasswordScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"request" | "reset">("request");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async () => {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError("Please enter your account email.");
      return;
    }

    setLoading(true);
    try {
      const res = await requestPasswordReset(email.trim());
      setNotice(
        res.dev_otp_preview
          ? `${res.message} Dev OTP: ${res.dev_otp_preview}`
          : res.message
      );
      setStep("reset");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not request reset OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setError(null);
    if (!otp.trim() || newPassword.length < 8) {
      setError("Enter the 6-digit OTP and a new password (min 8 chars).");
      return;
    }

    setLoading(true);
    try {
      await confirmPasswordReset(email.trim(), otp.trim(), newPassword);
      router.replace("/(auth)/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed.");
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
        <Text style={[styles.title, { color: palette.textPrimary }]}>Reset Password</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Request a verification OTP and set a new password.
        </Text>
      </View>

      {notice ? (
        <AppCard style={{ backgroundColor: palette.primarySoft }}>
          <Text style={[styles.noticeText, { color: palette.primary }]}>{notice}</Text>
        </AppCard>
      ) : null}

      <AppCard style={styles.card}>
        <TextInput
          label="Account Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          mode="outlined"
          disabled={step === "reset"}
        />

        {step === "reset" ? (
          <>
            <TextInput
              label="OTP Code"
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              mode="outlined"
            />
            <TextInput
              label="New Password (min 8 chars)"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              mode="outlined"
            />
          </>
        ) : null}

        {error ? <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text> : null}

        <AppButton
          label={step === "request" ? "Send Reset OTP" : "Update Password"}
          onPress={step === "request" ? handleRequestOtp : handleResetPassword}
          loading={loading}
          disabled={loading}
          icon={step === "request" ? "email-fast-outline" : "lock-reset"}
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
    fontSize: 25,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 14,
  },
  noticeText: {
    fontSize: 13,
    fontWeight: "700",
  },
  card: {
    gap: spacing.md,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "600",
  },
});

