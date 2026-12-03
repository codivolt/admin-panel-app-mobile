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
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <View style={[styles.dot, { backgroundColor: c.fg }]} />
      <Text style={[styles.text, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    alignSelf: "flex-start",
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 11,
    fontWeight: "700",
  },
});
