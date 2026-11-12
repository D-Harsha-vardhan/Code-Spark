import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { TextInput } from "react-native-paper";
import { useRouter } from "expo-router";

import { AppButton, AppCard, ScreenContainer, StatusBadge } from "@/components";
import { updateCurrentUser } from "@/features/authentication/authApi";
import { useAuthStore } from "@/store/useAuthStore";
import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "kn", label: "Kannada" },
  { code: "hi", label: "Hindi" },
];

export default function ProfileScreen() {
  const { isDark, palette, toggleTheme } = useAppTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);

  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [institution, setInstitution] = useState(user?.institution ?? "");
  const [department, setDepartment] = useState(user?.department ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [language, setLanguage] = useState(user?.preferred_language ?? "en");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!user) return null;

  const handleSave = async () => {
    setStatusMsg(null);
    setSaving(true);
    try {
      const updated = await updateCurrentUser({
        full_name: fullName,
        institution,
        department,
        bio,
        preferred_language: language,
      });
      setUser(updated);
      setStatusMsg("Profile updated.");
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/(auth)/welcome");
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={[styles.title, { color: palette.textPrimary }]}>Profile & Settings</Text>
        <View style={styles.badgeRow}>
          <StatusBadge label={`Role: ${user.role.toUpperCase()}`} tone="primary" />
          <StatusBadge
            label={user.is_verified ? "Verified" : "Unverified"}
            tone={user.is_verified ? "success" : "warning"}
          />
        </View>
      </View>

      <AppCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>Account Details</Text>
        <Text style={[styles.emailText, { color: palette.textSecondary }]}>{user.email}</Text>
        <TextInput label="Full Name" value={fullName} onChangeText={setFullName} mode="outlined" />
        <TextInput
          label="Institution"
          value={institution}
          onChangeText={setInstitution}
          mode="outlined"
        />
        <TextInput
          label="Department"
          value={department}
          onChangeText={setDepartment}
          mode="outlined"
        />
        <TextInput
          label="Bio"
          value={bio}
          onChangeText={setBio}
          multiline
          numberOfLines={3}
          mode="outlined"
        />

        <Text style={[styles.subLabel, { color: palette.textPrimary }]}>Language Preference</Text>
        <View style={styles.langRow}>
          {LANGUAGES.map((l) => {
            const active = language === l.code;
            return (
              <TouchableOpacity
                key={l.code}
                onPress={() => setLanguage(l.code)}
                style={[
                  styles.langChip,
                  {
                    backgroundColor: active ? palette.primary : palette.surfaceElevated,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text style={{ color: active ? "#FFFFFF" : palette.textPrimary, fontWeight: "600" }}>
                  {l.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {statusMsg ? (
          <Text style={[styles.statusText, { color: palette.primary }]}>{statusMsg}</Text>
        ) : null}

        <AppButton
          label="Save Profile"
          onPress={handleSave}
          loading={saving}
          disabled={saving}
          icon="content-save-outline"
        />
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>Appearance</Text>
        <AppButton
          label={`Switch to ${isDark ? "Light" : "Dark"} Theme`}
          onPress={toggleTheme}
          variant="secondary"
          icon={isDark ? "weather-sunny" : "weather-night"}
        />
      </AppCard>

      <AppButton
        label="Sign Out"
        onPress={handleLogout}
        variant="outline"
        icon="logout"
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.sm },
  title: { fontSize: 24, fontWeight: "800" },
  badgeRow: { flexDirection: "row", gap: spacing.sm },
  card: { gap: spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: "700" },
  emailText: { fontSize: 13 },
  subLabel: { fontSize: 13, fontWeight: "700" },
  langRow: { flexDirection: "row", gap: spacing.sm },
  langChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  statusText: { fontSize: 13, fontWeight: "600" },
});

