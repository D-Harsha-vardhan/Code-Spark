import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Slot, useRouter } from "expo-router";

import { RoleTabBar } from "@/components";
import { useAuthStore } from "@/store/useAuthStore";
import { useAppTheme } from "@/theme/ThemeProvider";

export default function AppShellLayout() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);

  useEffect(() => {
    if (hydrated && !user) {
      router.replace("/(auth)/welcome");
    }
  }, [hydrated, user, router]);

  if (!user) {
    return null;
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={styles.content}>
        <Slot />
      </View>
      <RoleTabBar role={user.role} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});

