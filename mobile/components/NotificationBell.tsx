import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import { fetchNotifications } from "@/features/authentication/authApi";
import { useAppTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

export function NotificationBell() {
  const { palette } = useAppTheme();
  const router = useRouter();

  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: fetchNotifications,
  });

  const unreadCount = (data ?? []).filter((n) => !n.is_read).length;

  return (
    <TouchableOpacity
      onPress={() => router.push("/(app)/notifications")}
      style={[
        styles.button,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
      accessibilityLabel="Notifications"
    >
      <MaterialCommunityIcons name="bell-outline" size={22} color={palette.textPrimary} />
      {unreadCount > 0 ? (
        <View style={[styles.badge, { backgroundColor: palette.danger }]}>
          <Text style={styles.badgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
});

