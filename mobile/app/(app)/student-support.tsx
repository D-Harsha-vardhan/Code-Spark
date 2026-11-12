import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { AppButton, AppCard, RoleGuard, ScreenContainer, StatusBadge } from "@/components";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function StudentSupportScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();

  return (
    <RoleGuard allowedRoles={["counselor", "admin"]}>
      <ScreenContainer>
        <View style={styles.header}>
          <StatusBadge label="Student Success & Advising" tone="primary" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>Student Support Hub</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Coordinate academic guidance, retention interventions, and explainable risk insights.
          </Text>
        </View>

        <AppCard style={styles.card}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>Retention Shortcuts</Text>
          <AppButton
            label="Open Risk Monitoring (SHAP Drivers)"
            onPress={() => router.replace("/(app)/risk-monitoring")}
            icon="shield-alert-outline"
          />
          <AppButton
            label="Manage Interventions Queue"
            onPress={() => router.replace("/(app)/interventions")}
            variant="secondary"
            icon="clipboard-pulse-outline"
          />
          <AppButton
            label="Student Success AI Agent"
            onPress={() => router.replace("/(app)/ai-assistant")}
            variant="outline"
            icon="robot-outline"
          />
        </AppCard>

        <AppCard style={styles.card}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>Ethical Advising Policy</Text>
          <Text style={{ color: palette.textSecondary, fontSize: 13, lineHeight: 20 }}>
            1. All model outputs are probabilistic risk indicators, not deterministic student labels.{"\n"}
            2. Never disclose predictive scores in ways that demotivate or penalize students.{"\n"}
            3. Use early retention insights to trigger proactive academic tutoring and counseling.
          </Text>
        </AppCard>
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 19 },
  card: { gap: spacing.md },
  cardTitle: { fontSize: 16, fontWeight: "700" },
});
