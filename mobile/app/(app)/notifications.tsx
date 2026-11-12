import React from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import { AppCard, EmptyState, ScreenContainer, StatusBadge } from "@/components";
import { fetchNotifications, markNotificationRead } from "@/features/authentication/authApi";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function NotificationsScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const queryClient = useQueryClient();

  const notifQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: fetchNotifications,
  });

  const readMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backText, { color: palette.primary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: palette.textPrimary }]}>Notifications</Text>
      </View>

      {notifQuery.isLoading ? (
        <ActivityIndicator size="large" color={palette.primary} />
      ) : (notifQuery.data ?? []).length === 0 ? (
        <EmptyState
          icon="bell-check-outline"
          title="You're all caught up"
          description="New grading updates, learning reminders, and alerts will appear here."
        />
      ) : (
        (notifQuery.data ?? []).map((item) => (
          <TouchableOpacity
            key={item.id}
            onPress={() => {
              if (!item.is_read) readMutation.mutate(item.id);
            }}
          >
            <AppCard style={styles.card}>
              <View style={styles.row}>
                <Text style={[styles.itemTitle, { color: palette.textPrimary }]}>
                  {item.title}
                </Text>
                <StatusBadge
                  label={item.is_read ? "Read" : "Unread"}
                  tone={item.is_read ? "neutral" : "primary"}
                />
              </View>
              <Text style={[styles.body, { color: palette.textSecondary }]}>{item.body}</Text>
            </AppCard>
          </TouchableOpacity>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  backText: { fontSize: 14, fontWeight: "600" },
  title: { fontSize: 24, fontWeight: "800" },
  card: { gap: spacing.xs },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  itemTitle: { fontSize: 15, fontWeight: "700", flex: 1 },
  body: { fontSize: 13, lineHeight: 19 },
});

