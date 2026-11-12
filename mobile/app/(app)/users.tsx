import React, { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";

import {
  AppCard,
  EmptyState,
  RoleGuard,
  ScreenContainer,
  SearchFilterBar,
  StatusBadge,
} from "@/components";
import { fetchAdminUsers } from "@/features/authentication/authApi";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

const ROLE_FILTERS = ["All", "student", "teacher", "counselor", "admin"];

export default function AdminUsersScreen() {
  const { palette } = useAppTheme();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");

  const usersQuery = useQuery({
    queryKey: ["admin-users"],
    queryFn: fetchAdminUsers,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (usersQuery.data ?? []).filter((u) => {
      const matchesRole = roleFilter === "All" || u.role === roleFilter;
      const matchesText =
        !q ||
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.department ?? "").toLowerCase().includes(q);
      return matchesRole && matchesText;
    });
  }, [usersQuery.data, query, roleFilter]);

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <ScreenContainer>
        <Text style={[styles.title, { color: palette.textPrimary }]}>User Directory</Text>

        <SearchFilterBar
          query={query}
          onChangeQuery={setQuery}
          placeholder="Search name, email, department..."
          filters={ROLE_FILTERS}
          selectedFilter={roleFilter}
          onSelectFilter={setRoleFilter}
        />

        {usersQuery.isLoading ? (
          <ActivityIndicator size="large" color={palette.primary} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="account-search-outline"
            title="No matching accounts"
            description="Try clearing your search or selecting a different role filter."
          />
        ) : (
          filtered.map((u) => (
            <AppCard key={u.id} style={styles.userCard}>
              <View style={styles.row}>
                <View style={styles.info}>
                  <Text style={[styles.name, { color: palette.textPrimary }]}>{u.full_name}</Text>
                  <Text style={[styles.email, { color: palette.textSecondary }]}>{u.email}</Text>
                </View>
                <StatusBadge label={u.role.toUpperCase()} tone="primary" />
              </View>
              <Text style={[styles.meta, { color: palette.textSecondary }]}>
                {u.institution ?? "No institution"} •{" "}
                {u.is_verified ? "Verified" : "Pending OTP"}
              </Text>
            </AppCard>
          ))
        )}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: "800" },
  userCard: { gap: spacing.xs },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: "700" },
  email: { fontSize: 13 },
  meta: { fontSize: 12 },
});

