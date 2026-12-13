import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet } from "react-native";

import { useTheme } from "../context/ThemeContext";
import { radius, spacing, type ThemeColors } from "../theme";

interface BackButtonProps {
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}

export function BackButton({ onPress, icon = "arrow-back" }: BackButtonProps) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  return (
    <Pressable
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel="بازگشت"
      onPress={onPress}
      style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
    >
      <Ionicons name={icon} size={20} color={colors.fg} />
    </Pressable>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    btn: {
      width: 38,
      height: 38,
      borderRadius: radius.lg,
      backgroundColor: "transparent",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    btnPressed: { opacity: 0.6, transform: [{ scale: 0.94 }] },
  });
