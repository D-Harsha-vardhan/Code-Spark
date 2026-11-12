import React, { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  AppButton,
  AppCard,
  EmptyState,
  RoleGuard,
  ScreenContainer,
  SearchFilterBar,
  StatusBadge,
} from "@/components";
import { fetchInterventions, updateIntervention } from "@/features/dropout-prediction/dropoutApi";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

const STATUS_FILTERS = ["All", "scheduled", "in_progress", "completed"];

export default function InterventionsScreen() {
  const { palette } = useAppTheme();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("All");

  const plansQuery = useQuery({
    queryKey: ["counselor-interventions"],
    queryFn: fetchInterventions,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      updateIntervention(id, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["counselor-interventions"] });
    },
  });

  const filtered = useMemo(() => {
    return (plansQuery.data ?? []).filter(
      (p) => filter === "All" || p.status === filter
    );
  }, [plansQuery.data, filter]);

  return (
    <RoleGuard allowedRoles={["counselor", "admin"]}>
      <ScreenContainer>
        <View style={styles.header}>
          <StatusBadge label="Retention Interventions" tone="primary" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>Intervention Task Queue</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Track scheduled check-ins, study referrals, and outcome notes for at-risk learners.
          </Text>
        </View>

        <SearchFilterBar
          query=""
          onChangeQuery={() => {}}
          filters={STATUS_FILTERS}
          selectedFilter={filter}
          onSelectFilter={setFilter}
        />

        {plansQuery.isLoading ? (
          <ActivityIndicator size="large" color={palette.primary} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="clipboard-check-outline"
            title="No Active Plans"
            description="All scheduled interventions have been resolved or none are in this status."
          />
        ) : (
          filtered.map((item) => {
            const tone =
              item.priority === "High"
                ? "danger"
                : item.priority === "Moderate"
                  ? "warning"
                  : "neutral";

            return (
              <AppCard key={item.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.name, { color: palette.textPrimary }]}>
                    {item.student_name}
                  </Text>
                  <StatusBadge label={item.priority} tone={tone} />
                </View>

                <Text style={[styles.planTitle, { color: palette.textPrimary }]}>{item.title}</Text>
                <Text style={[styles.desc, { color: palette.textSecondary }]}>
                  {item.description}
                </Text>
                <Text style={[styles.meta, { color: palette.textSecondary }]}>
                  Scheduled: {item.scheduled_date ?? "TBD"} • Status:{" "}
                  {item.status.replace("_", " ").toUpperCase()}
                </Text>

                <View style={styles.btnRow}>
                  {item.status !== "in_progress" && item.status !== "completed" ? (
                    <AppButton
                      label="Mark In Progress"
                      onPress={() => updateMutation.mutate({ id: item.id, status: "in_progress" })}
                      variant="outline"
                      style={styles.flexBtn}
                    />
                  ) : null}
                  {item.status !== "completed" ? (
                    <AppButton
                      label="Mark Completed"
                      onPress={() => updateMutation.mutate({ id: item.id, status: "completed" })}
                      variant="secondary"
                      icon="check"
                      style={styles.flexBtn}
                    />
                  ) : null}
                </View>
              </AppCard>
            );
          })
        )}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 19 },
  card: { gap: spacing.sm },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { fontSize: 16, fontWeight: "800" },
  planTitle: { fontSize: 14, fontWeight: "700" },
  desc: { fontSize: 13, lineHeight: 19 },
  meta: { fontSize: 12 },
  btnRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
  flexBtn: { flex: 1 },
});
