import React from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

interface SearchFilterBarProps {
  query: string;
  onChangeQuery: (text: string) => void;
  placeholder?: string;
  filters?: string[];
  selectedFilter?: string;
  onSelectFilter?: (filter: string) => void;
}

export function SearchFilterBar({
  query,
  onChangeQuery,
  placeholder = "Search...",
  filters = [],
  selectedFilter,
  onSelectFilter,
}: SearchFilterBarProps) {
  const { palette } = useAppTheme();

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.searchBox,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <MaterialCommunityIcons name="magnify" size={20} color={palette.textSecondary} />
        <TextInput
          value={query}
          onChangeText={onChangeQuery}
          placeholder={placeholder}
          placeholderTextColor={palette.textSecondary}
          style={[styles.input, { color: palette.textPrimary }]}
        />
        {query ? (
          <TouchableOpacity onPress={() => onChangeQuery("")} accessibilityLabel="Clear search">
            <MaterialCommunityIcons name="close-circle" size={18} color={palette.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {filters.length > 0 && onSelectFilter ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {filters.map((item) => {
            const active = item === selectedFilter;
            return (
              <TouchableOpacity
                key={item}
                onPress={() => onSelectFilter(item)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? palette.primary : palette.surface,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? "#FFFFFF" : palette.textSecondary },
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 2,
  },
  filterRow: {
    gap: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
  },
});

