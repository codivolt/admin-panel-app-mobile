import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { Text } from "./Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, spacing } from "../theme";

type Tone = "primary" | "secondary" | "danger" | "success" | "muted" | "info";

interface ListActionButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  label?: string;
  tone?: Tone;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
  /** Falls back to `label` when omitted. */
  accessibilityLabel?: string;
  style?: any;
}

export function ListActionButton({
  icon,
  label,
  tone = "primary",
  onPress,
  disabled = false,
  loading = false,
  compact,
  accessibilityLabel,
  style,
}: ListActionButtonProps) {
  const { colors } = useTheme();
  const isCompact = compact ?? !label;
  const palette = {
    primary: { color: colors.primary, bg: colors.primarySoft, border: "rgba(255,45,111,0.28)" },
    secondary: { color: colors.secondary, bg: colors.secondarySoft, border: "rgba(34,211,238,0.26)" },
    danger: { color: colors.danger, bg: colors.dangerBg, border: "rgba(248,113,113,0.24)" },
    success: { color: colors.success, bg: colors.successBg, border: "rgba(34,197,94,0.24)" },
    muted: { color: colors.muted, bg: colors.surface2, border: colors.border },
    info: { color: colors.info, bg: colors.surface2, border: colors.border },
  }[tone];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled || loading}
      hitSlop={4}
      style={({ pressed }) => [
        isCompact ? styles.compact : styles.full,
        { backgroundColor: palette.bg, borderColor: palette.border },
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.color} />
      ) : (
        <View style={isCompact ? styles.compactInner : styles.fullInner}>
          <Ionicons name={icon} size={isCompact ? 16 : 15} color={palette.color} />
          {label ? (
            <Text style={[styles.label, { color: palette.color }]}>{label}</Text>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  full: {
    flex: 1,
    minHeight: 44,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 9,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  compact: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  fullInner: { flexDirection: "row-reverse", alignItems: "center", gap: 5 },
  compactInner: { alignItems: "center", justifyContent: "center" },
  label: { fontSize: 11.5, fontWeight: "800" },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.6 },
});
