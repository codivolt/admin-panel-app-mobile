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
  /** Border radius override; defaults to a soft squircle. */
  radius?: number;
  style?: any;
}

const withAlpha = (hex: string, alpha: number) => {
  const h = hex.replace("#", "");
  if (h.length < 6) return hex;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

export function IconBadge({
  icon,
  size = 20,
  containerSize = 44,
  tone = "primary",
  color,
  backgroundColor,
  radius,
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
  const softMap: Record<Tone, string> = {
    primary: colors.primarySoft,
    secondary: colors.secondarySoft,
    danger: colors.dangerBg,
    success: colors.successBg,
    accent: colors.accentSoft,
    muted: colors.surface2,
    info: colors.secondarySoft,
  };
  const resolvedColor = color ?? colorMap[tone];
  const resolvedBg = backgroundColor ?? softMap[tone];

  return (
    <View
      style={[
        styles.tile,
        {
          width: containerSize,
          height: containerSize,
          borderRadius: radius ?? containerSize / 2.8,
          backgroundColor: resolvedBg,
          borderColor: withAlpha(resolvedColor, 0.24),
        },
        style,
      ]}
    >
      <Ionicons name={icon} size={size} color={resolvedColor} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
});
