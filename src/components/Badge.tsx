import React from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "./Typography";
import { useTheme } from "../context/ThemeContext";
import { radius } from "../theme";

interface BadgeProps {
  label: string;
  color?: "success" | "warning" | "danger" | "info" | "primary" | "muted";
}

export function Badge({ label, color = "muted" }: BadgeProps) {
  const { colors } = useTheme();

  const map = {
    success: { fg: colors.success, bg: colors.successBg },
    warning: { fg: colors.warning, bg: colors.warningBg },
    danger: { fg: colors.danger, bg: colors.dangerBg },
    info: { fg: colors.info, bg: colors.secondarySoft },
    primary: { fg: colors.primary, bg: colors.primarySoft },
    muted: { fg: colors.muted, bg: colors.surface2 },
  };
  const c = map[color];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: c.bg, borderColor: withAlpha(c.fg, 0.22) },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: c.fg }]} />
      <Text numberOfLines={1} style={[styles.text, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

function withAlpha(hex: string, alpha: number) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((ch) => ch + ch).join("") : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 11,
    fontWeight: "800",
    flexShrink: 1,
  },
});
