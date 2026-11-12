import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { usePathname, useRouter, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { UserRole } from "@/features/authentication/types";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export interface RoleTabItem {
  key: string;
  label: string;
  href: Href;
  matchPath: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}

export const ROLE_TABS: Record<UserRole, RoleTabItem[]> = {
  student: [
    { key: "home", label: "Home", href: "/(app)/home", matchPath: "/home", icon: "home-outline" },
    { key: "learn", label: "Learn", href: "/(app)/learn", matchPath: "/learn", icon: "book-open-variant" },
    {
      key: "assessments",
      label: "Assessments",
      href: "/(app)/assessments",
      matchPath: "/assessments",
      icon: "clipboard-check-outline",
    },
    {
      key: "assistant",
      label: "AI",
      href: "/(app)/ai-assistant",
      matchPath: "/ai-assistant",
      icon: "robot-outline",
    },
    {
      key: "opportunities",
      label: "Explore",
      href: "/(app)/opportunities",
      matchPath: "/opportunities",
      icon: "compass-outline",
    },
    {
      key: "profile",
      label: "Profile",
      href: "/(app)/profile",
      matchPath: "/profile",
      icon: "account-circle-outline",
    },
  ],
  teacher: [
    { key: "home", label: "Home", href: "/(app)/home", matchPath: "/home", icon: "home-outline" },
    {
      key: "classes",
      label: "Classes",
      href: "/(app)/classes",
      matchPath: "/classes",
      icon: "google-classroom",
    },
    {
      key: "assessments",
      label: "Assessments",
      href: "/(app)/assessments",
      matchPath: "/assessments",
      icon: "clipboard-text-outline",
    },
    {
      key: "grading",
      label: "Grading",
      href: "/(app)/grading",
      matchPath: "/grading",
      icon: "file-document-edit-outline",
    },
    {
      key: "assistant",
      label: "AI",
      href: "/(app)/ai-assistant",
      matchPath: "/ai-assistant",
      icon: "robot-outline",
    },
    {
      key: "profile",
      label: "Profile",
      href: "/(app)/profile",
      matchPath: "/profile",
      icon: "account-circle-outline",
    },
  ],
  counselor: [
    { key: "home", label: "Home", href: "/(app)/home", matchPath: "/home", icon: "home-outline" },
    {
      key: "support",
      label: "Support",
      href: "/(app)/student-support",
      matchPath: "/student-support",
      icon: "account-heart-outline",
    },
    {
      key: "risk",
      label: "Risk",
      href: "/(app)/risk-monitoring",
      matchPath: "/risk-monitoring",
      icon: "shield-alert-outline",
    },
    {
      key: "interventions",
      label: "Plans",
      href: "/(app)/interventions",
      matchPath: "/interventions",
      icon: "clipboard-pulse-outline",
    },
    {
      key: "assistant",
      label: "AI",
      href: "/(app)/ai-assistant",
      matchPath: "/ai-assistant",
      icon: "robot-outline",
    },
    {
      key: "profile",
      label: "Profile",
      href: "/(app)/profile",
      matchPath: "/profile",
      icon: "account-circle-outline",
    },
  ],
  admin: [
    { key: "home", label: "Overview", href: "/(app)/home", matchPath: "/home", icon: "view-dashboard-outline" },
    { key: "users", label: "Users", href: "/(app)/users", matchPath: "/users", icon: "account-group-outline" },
    {
      key: "academic",
      label: "Academic",
      href: "/(app)/academic-management",
      matchPath: "/academic-management",
      icon: "school-outline",
    },
    {
      key: "analytics",
      label: "Analytics",
      href: "/(app)/analytics",
      matchPath: "/analytics",
      icon: "chart-box-outline",
    },
    {
      key: "profile",
      label: "Profile",
      href: "/(app)/profile",
      matchPath: "/profile",
      icon: "account-circle-outline",
    },
  ],
};

export function RoleTabBar({ role }: { role: UserRole }) {
  const { palette } = useAppTheme();
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabs = ROLE_TABS[role];

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
          paddingBottom: Math.max(insets.bottom, spacing.sm),
        },
      ]}
    >
      {tabs.map((tab) => {
        const active = pathname === tab.matchPath || pathname.startsWith(`${tab.matchPath}/`);
        const color = active ? palette.primary : palette.textSecondary;

        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tabItem}
            onPress={() => router.replace(tab.href)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <MaterialCommunityIcons name={tab.icon} size={22} color={color} />
            <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingVertical: 2,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: "600",
  },
});

