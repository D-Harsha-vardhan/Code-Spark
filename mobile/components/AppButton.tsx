import React from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { Button } from "react-native-paper";

import { useAppTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "outline";
  icon?: string;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function AppButton({
  label,
  onPress,
  variant = "primary",
  icon,
  loading = false,
  disabled = false,
  style,
}: AppButtonProps) {
  const { palette } = useAppTheme();

  const mode = variant === "outline" ? "outlined" : variant === "secondary" ? "contained-tonal" : "contained";

  return (
    <Button
      mode={mode}
      onPress={onPress}
      icon={icon}
      loading={loading}
      disabled={disabled}
      buttonColor={variant === "primary" ? palette.primary : undefined}
      contentStyle={styles.content}
      style={[styles.button, style]}
      labelStyle={styles.label}
    >
      {label}
    </Button>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.md,
  },
  content: {
    paddingVertical: 6,
  },
  label: {
    fontWeight: "600",
    letterSpacing: 0.2,
  },
});
