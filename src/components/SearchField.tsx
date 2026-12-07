import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "../context/ThemeContext";
import { radius, spacing } from "../theme";
import { TextInput } from "./Typography";

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  onSubmit?: () => void;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  /** Overrides for the outer row (e.g. when placed in a toolbar). */
  style?: StyleProp<ViewStyle>;
};

/** Shared search input used on top of every list screen. */
export function SearchField({
  value,
  onChangeText,
  placeholder,
  onSubmit,
  autoCapitalize,
  style,
}: Props) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.toolbar, style]}>
      <View
        style={[
          styles.box,
          {
            backgroundColor: colors.surface2,
            borderColor: focused ? colors.primary : colors.border,
          },
        ]}
      >
        <Ionicons
          name="search"
          size={18}
          color={focused ? colors.primary : colors.muted}
        />
        <TextInput
          style={[styles.input, { color: colors.fg }]}
          placeholder={placeholder}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          returnKeyType="search"
          autoCapitalize={autoCapitalize}
          onSubmitEditing={onSubmit}
        />
        {value ? (
          <Pressable hitSlop={10} onPress={() => onChangeText("")}>
            <Ionicons name="close-circle" size={18} color={colors.mutedSoft} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  box: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    height: 48,
    borderRadius: radius.xl,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  input: { flex: 1, paddingVertical: 0, fontSize: 13.5 },
});
