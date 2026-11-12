import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { TextInput } from "react-native-paper";
import { useRouter } from "expo-router";

import { AppButton, AppCard, ScreenContainer, StatusBadge } from "@/components";
import { updateCurrentUser } from "@/features/authentication/authApi";
import { useAuthStore } from "@/store/useAuthStore";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function ProfileSetupScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [institution, setInstitution] = useState(user?.institution ?? "");
  const [department, setDepartment] = useState(user?.department ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);
    setLoading(true);
    try {
      const updated = await updateCurrentUser({
        institution,
        department,
        bio,
      });
      setUser(updated);
      router.replace("/(app)/home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <StatusBadge label={`Role: ${user?.role ?? "student"}`} tone="primary" />
        <Text style={[styles.title, { color: palette.textPrimary }]}>Complete Your Profile</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Help EduNexus tailor your academic workspace and recommendations.
        </Text>
      </View>

      <AppCard style={styles.card}>
        <TextInput
          label="Institution"
          value={institution}
          onChangeText={setInstitution}
          mode="outlined"
        />
        <TextInput
          label="Department / Program"
          value={department}
          onChangeText={setDepartment}
          mode="outlined"
        />
        <TextInput
          label="Short Bio / Academic Focus"
          value={bio}
          onChangeText={setBio}
          multiline
          numberOfLines={3}
          mode="outlined"
        />
        {error ? <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text> : null}

        <AppButton
          label="Save & Enter Workspace"
          onPress={handleSave}
          loading={loading}
          disabled={loading}
          icon="check"
        />
        <AppButton
          label="Skip for Now"
          onPress={() => router.replace("/(app)/home")}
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
  card: {
    gap: spacing.md,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "600",
  },
});

