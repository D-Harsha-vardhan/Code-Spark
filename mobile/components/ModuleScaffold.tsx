import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { AppCard, RoleGuard, ScreenContainer, StatusBadge } from "@/components";
import type { UserRole } from "@/features/authentication/types";
import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

interface ModuleScaffoldProps {
  allowedRoles: UserRole[];
  title: string;
  subtitle: string;
  badge: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  highlights: { title: string; detail: string }[];
}

export function ModuleScaffold({
  allowedRoles,
  title,
  subtitle,
  badge,
  icon,
  highlights,
}: ModuleScaffoldProps) {
  const { palette } = useAppTheme();

  return (
    <RoleGuard allowedRoles={allowedRoles}>
      <ScreenContainer>
        <View style={styles.header}>
          <StatusBadge label={badge} tone="primary" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>{title}</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>{subtitle}</Text>
        </View>

        <AppCard style={[styles.banner, { backgroundColor: palette.primarySoft }]}>
          <View style={[styles.iconBox, { backgroundColor: palette.surface }]}>
            <MaterialCommunityIcons name={icon} size={28} color={palette.primary} />
          </View>
          <Text style={[styles.bannerText, { color: palette.textPrimary }]}>
            Module workspace ready for live workflow integration in upcoming build phases.
          </Text>
        </AppCard>

        {highlights.map((item) => (
          <AppCard key={item.title} style={styles.itemCard}>
            <Text style={[styles.itemTitle, { color: palette.textPrimary }]}>{item.title}</Text>
            <Text style={[styles.itemDetail, { color: palette.textSecondary }]}>{item.detail}</Text>
          </AppCard>
        ))}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 14, lineHeight: 20 },
  banner: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  bannerText: { flex: 1, fontSize: 13, fontWeight: "600", lineHeight: 19 },
  itemCard: { gap: 4 },
  itemTitle: { fontSize: 15, fontWeight: "700" },
  itemDetail: { fontSize: 13, lineHeight: 19 },
});

