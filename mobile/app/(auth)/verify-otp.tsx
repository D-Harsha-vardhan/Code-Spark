import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { TextInput } from "react-native-paper";
import { useRouter } from "expo-router";

import { AppButton, AppCard, ScreenContainer, StatusBadge } from "@/components";
import { verifyOtpCode } from "@/features/authentication/authApi";
import { useAuthStore } from "@/store/useAuthStore";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function VerifyOtpScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const pendingDevOtp = useAuthStore((s) => s.pendingDevOtp);
  const setUser = useAuthStore((s) => s.setUser);
  const clearDevOtp = useAuthStore((s) => s.clearDevOtp);

  const [email, setEmail] = useState(user?.email ?? "");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async () => {
    setError(null);
    if (!email.trim() || otp.trim().length < 6) {
      setError("Enter your email and the 6-digit OTP code.");
      return;
    }

    setLoading(true);
    try {
      const updatedUser = await verifyOtpCode(email.trim(), otp.trim());
      setUser(updatedUser);
      clearDevOtp();
      router.replace("/(auth)/profile-setup");
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <StatusBadge label="Account Verification" tone="primary" />
        <Text style={[styles.title, { color: palette.textPrimary }]}>Verify Your Account</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Enter the 6-digit OTP generated for your account to unlock full verification.
        </Text>
      </View>

      {pendingDevOtp ? (
        <AppCard style={{ backgroundColor: palette.primarySoft }}>
          <Text style={[styles.noticeText, { color: palette.primary }]}>{pendingDevOtp}</Text>
        </AppCard>
      ) : null}

      <AppCard style={styles.card}>
        <TextInput
          label="Email Address"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          mode="outlined"
        />
        <TextInput
          label="6-Digit OTP Code"
          value={otp}
          onChangeText={setOtp}
          keyboardType="number-pad"
          maxLength={6}
          mode="outlined"
        />
        {error ? <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text> : null}

        <AppButton
          label="Verify OTP"
          onPress={handleVerify}
          loading={loading}
          disabled={loading}
          icon="check-decagram-outline"
        />
        <AppButton
          label="Continue to Profile Setup"
          onPress={() => router.replace("/(auth)/profile-setup")}
          variant="outline"
        />
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.sm,
  },
  title: {
    fontSize: 25,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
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

