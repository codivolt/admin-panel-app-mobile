import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useTheme } from "../context/ThemeContext";
import { radius, spacing } from "../theme";
import { Text } from "./Typography";

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
  /** Gradient of the icon bubble. */
  gradient?: readonly [string, string];
  actionLabel?: string;
  onAction?: () => void;
};

/** Shared empty state used by every list screen. */
export function EmptyState({
  icon,
  title,
  text,
  gradient = ["rgba(255,45,111,0.28)", "rgba(34,211,238,0.14)"],
  actionLabel,
  onAction,
}: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrap}>
      <LinearGradient colors={gradient} style={styles.icon}>
        <Ionicons name={icon} size={24} color={colors.fg} />
      </LinearGradient>
      <Text style={[styles.title, { color: colors.fg }]}>{title}</Text>
      <Text style={[styles.text, { color: colors.muted }]}>{text}</Text>
      {actionLabel && onAction ? (
        <Pressable
          style={[
            styles.button,
            {
              backgroundColor: colors.primarySoft,
              borderColor: "rgba(255,45,111,0.3)",
            },
          ]}
          onPress={onAction}
        >
          <Text style={[styles.buttonText, { color: colors.primary }]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  icon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  title: { fontSize: 14, fontWeight: "800", textAlign: "center" },
  text: {
    fontSize: 12,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 6,
  },
  button: {
    marginTop: spacing.md,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  buttonText: { fontSize: 11.5, fontWeight: "800" },
});
