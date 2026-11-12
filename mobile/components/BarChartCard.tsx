import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";
import { AppCard } from "./AppCard";
import { StatusBadge } from "./StatusBadge";

export interface ChartDatum {
  label: string;
  value: number; // 0-100 or arbitrary positive
  displayValue?: string;
  color?: string;
}

interface BarChartCardProps {
  title: string;
  subtitle?: string;
  badgeText?: string;
  data: ChartDatum[];
  maxValue?: number;
}

export function BarChartCard({
  title,
  subtitle,
  badgeText,
  data,
  maxValue,
}: BarChartCardProps) {
  const { palette } = useAppTheme();
  const max = maxValue ?? Math.max(...data.map((d) => d.value), 1);

  return (
    <AppCard style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: palette.textPrimary }]}>{title}</Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: palette.textSecondary }]}>{subtitle}</Text>
          ) : null}
        </View>
        {badgeText ? <StatusBadge label={badgeText} tone="neutral" /> : null}
      </View>

      <View style={styles.chartArea}>
        {data.map((item) => {
          const ratio = Math.max(0.06, Math.min(1, item.value / max));
          return (
            <View key={item.label} style={styles.barColumn}>
              <Text style={[styles.barValue, { color: palette.textSecondary }]}>
                {item.displayValue ?? `${Math.round(item.value)}`}
              </Text>
              <View style={[styles.barTrack, { backgroundColor: palette.surfaceElevated }]}>
                <View
                  style={[
                    styles.barFill,
                    {
                      height: `${Math.round(ratio * 100)}%`,
                      backgroundColor: item.color ?? palette.primary,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.barLabel, { color: palette.textSecondary }]} numberOfLines={2}>
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 12,
  },
  chartArea: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  barColumn: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xs,
  },
  barValue: {
    fontSize: 11,
    fontWeight: "700",
  },
  barTrack: {
    width: "75%",
    height: 96,
    borderRadius: radius.sm,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  barFill: {
    width: "100%",
    borderRadius: radius.sm,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
});

