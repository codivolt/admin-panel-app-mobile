import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "./Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

interface StatCardProps {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  color?: "primary" | "secondary" | "accent" | "success";
  hint?: string;
}

const withAlpha = (hex: string, alpha: number) => {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

export function StatCard({
  label,
  value,
  icon,
  color = "primary",
  hint,
}: StatCardProps) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const map = {
    primary: { fg: colors.primary, bg: colors.primarySoft },
    secondary: { fg: colors.secondary, bg: colors.secondarySoft },
    accent: { fg: colors.accent, bg: colors.accentSoft },
    success: { fg: colors.success, bg: colors.successBg },
  };
  const c = map[color];

  return (
    <View style={styles.card}>
      <LinearGradient
        colors={[withAlpha(c.fg, 0.16), withAlpha(c.fg, 0)]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.2, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[c.fg, c.fg]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.accentLine, { opacity: 0.9 }]}
      />
      <View style={[styles.deco, { backgroundColor: c.bg }]} />

      <View style={styles.top}>
        <LinearGradient
          colors={[c.fg, withAlpha(c.fg, 0.68)]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.iconBox}
        >
          <Ionicons name={icon} size={19} color="#ffffff" />
        </LinearGradient>
        <Text style={styles.label}>{label}</Text>
      </View>

      <Text
        style={[styles.value, { fontSize: value.length > 16 ? 16 : value.length > 12 ? 20 : 28 }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
      >
        {value}
      </Text>
      {hint ? (
        <View style={styles.hintRow}>
          <View style={[styles.hintDot, { backgroundColor: c.fg }]} />
          <Text style={styles.hint}>{hint}</Text>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      overflow: "hidden",
      ...shadow.card,
    },
    accentLine: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 3,
    },
    deco: {
      position: "absolute",
      top: -30,
      right: -30,
      width: 90,
      height: 90,
      borderRadius: 45,
      opacity: 0.5,
    },
    top: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.md,
      marginBottom: spacing.md,
    },
    iconBox: {
      width: 40,
      height: 40,
      borderRadius: radius.lg,
      alignItems: "center",
      justifyContent: "center",
      shadowColor: "#000",
      shadowOpacity: 0.2,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 3,
    },
    label: {
      flex: 1,
      color: colors.muted,
      fontSize: 12,
      fontWeight: "600",
    },
    value: {
      color: colors.fg,
      fontSize: 28,
      fontWeight: "900",
      letterSpacing: -0.5,
      width: "100%",
      textAlign: "right",
    },
    hintRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 6,
      marginTop: 6,
    },
    hintDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    hint: {
      color: colors.mutedSoft,
      fontSize: 11,
      fontWeight: "500",
    },
  });