import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

interface ProgressBarProps {
  label?: string;
  progress: number; // 0 to 1
  valueText?: string;
  color?: string;
}

export function ProgressBar({ label, progress, valueText, color }: ProgressBarProps) {
  const { palette } = useAppTheme();
  const clamped = Math.max(0, Math.min(1, progress));
  const pct = `${Math.round(clamped * 100)}%`;

  return (
    <View style={styles.wrapper}>
      {label || valueText ? (
        <View style={styles.headerRow}>
          {label ? (
            <Text style={[styles.label, { color: palette.textPrimary }]} numberOfLines={1}>
              {label}
            </Text>
          ) : (
            <View />
          )}
          <Text style={[styles.value, { color: palette.textSecondary }]}>
            {valueText ?? pct}
          </Text>
        </View>
      ) : null}
      <View style={[styles.track, { backgroundColor: palette.surfaceElevated }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${Math.round(clamped * 100)}%`,
              backgroundColor: color ?? palette.primary,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  value: {
    fontSize: 12,
    fontWeight: "700",
  },
  track: {
    height: 8,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: radius.pill,
  },
});

