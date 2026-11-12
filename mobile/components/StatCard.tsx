import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";
import { AppCard } from "./AppCard";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  accentColor?: string;
  subtitle?: string;
}

export function StatCard({ label, value, icon, accentColor, subtitle }: StatCardProps) {
  const { palette } = useAppTheme();
  const color = accentColor ?? palette.primary;

  return (
    <AppCard style={styles.card}>
      <View style={[styles.iconBox, { backgroundColor: palette.surfaceElevated }]}>
        <MaterialCommunityIcons name={icon} size={20} color={color} />
      </View>
      <Text style={[styles.value, { color: palette.textPrimary }]}>{value}</Text>
      <Text style={[styles.label, { color: palette.textSecondary }]} numberOfLines={2}>
        {label}
      </Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color }]}>{subtitle}</Text>
      ) : null}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 135,
    gap: spacing.xs,
    padding: spacing.md,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  value: {
    fontSize: 22,
    fontWeight: "800",
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
  },
  subtitle: {
    fontSize: 11,
    fontWeight: "600",
  },
});

