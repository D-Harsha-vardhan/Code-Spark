import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";

import { AppButton, AppCard, EmptyState, RoleGuard, ScreenContainer, StatusBadge } from "@/components";
import { getPendingSubmissionCount, syncPendingSubmissions } from "@/features/adaptive-learning/offlineDb";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function LearningHistoryScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();

  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refreshCount = async () => {
    const c = await getPendingSubmissionCount();
    setPendingCount(c);
  };

  useEffect(() => {
    void refreshCount();
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    setMessage(null);
    const res = await syncPendingSubmissions();
    setSyncing(false);
    if (res.error) {
      setMessage(`Sync error: ${res.error}`);
    } else {
      setMessage(`Successfully synchronized ${res.synced} submission(s)!`);
      void refreshCount();
    }
  };

  return (
    <RoleGuard allowedRoles={["student"]}>
      <ScreenContainer>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: palette.primary }]}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <StatusBadge label="Offline Learning & SQLite Sync" tone="primary" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>Offline Learning Sync</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Approved lessons and completed quizzes are cached locally. Submissions made while
            offline are held in mobile SQLite and synchronized when connected.
          </Text>
        </View>

        {message ? (
          <AppCard style={{ backgroundColor: palette.primarySoft }}>
            <Text style={{ color: palette.primary, fontWeight: "600" }}>{message}</Text>
          </AppCard>
        ) : null}

        <AppCard style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                Pending Offline Submissions
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
                {pendingCount === 0
                  ? "All quiz submissions are synchronized with the cloud."
                  : `${pendingCount} record(s) queued for synchronization.`}
              </Text>
            </View>
            <StatusBadge
              label={pendingCount > 0 ? `${pendingCount} Queued` : "Synchronized"}
              tone={pendingCount > 0 ? "warning" : "success"}
            />
          </View>
          {pendingCount > 0 ? (
            <AppButton
              label={syncing ? "Syncing..." : "Sync Pending Records"}
              onPress={handleSync}
              loading={syncing}
              icon="sync"
            />
          ) : null}
        </AppCard>

        <AppCard style={styles.card}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            Offline Storage Policy
          </Text>
          <Text style={{ color: palette.textSecondary, fontSize: 13, lineHeight: 20 }}>
            • Approved lessons & practice questions are stored in Expo SQLite.{"\n"}
            • Live generative AI features (e.g. streaming LLM conversations) require network
            connectivity and do not run offline.
          </Text>
        </AppCard>
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  backLink: { fontSize: 14, fontWeight: "600" },
  header: { gap: spacing.xs },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 19 },
  card: { gap: spacing.sm },
  cardTitle: { fontSize: 15, fontWeight: "700" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
});

