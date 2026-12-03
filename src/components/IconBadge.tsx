import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";

type Tone =
  | "primary"
  | "secondary"
  | "danger"
  | "success"
  | "accent"
  | "muted"
  | "info";

interface IconBadgeProps {
  icon: keyof typeof Ionicons.glyphMap;
  size?: number;
  containerSize?: number;
  tone?: Tone;
  color?: string;
  backgroundColor?: string;
  style?: any;
}

export function IconBadge({
  icon,
  size = 20,
  containerSize = 44,
  tone = "primary",
  color,
  style,
}: IconBadgeProps) {
  const { colors } = useTheme();
  const colorMap: Record<Tone, string> = {
    primary: colors.primary,
    secondary: colors.secondary,
    danger: colors.danger,
    success: colors.success,
    accent: colors.accent,
    muted: colors.muted,
    info: colors.info,
  };
  const resolvedColor = color ?? colorMap[tone];
  return (
    <View
      style={[
        {
          width: containerSize,
          height: containerSize,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <Ionicons name={icon} size={size} color={resolvedColor} />
    </View>
  );
}
