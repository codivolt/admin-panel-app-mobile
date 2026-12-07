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
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.ring}
      >
        <View style={[styles.icon, { backgroundColor: colors.surface }]}>
          <Ionicons name={icon} size={26} color={colors.primary} />
        </View>
      </LinearGradient>
      <Text style={[styles.title, { color: colors.fg }]}>{title}</Text>
      <Text style={[styles.text, { color: colors.muted }]}>{text}</Text>
      {actionLabel && onAction ? (
        <Pressable
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: colors.primarySoft,
              borderColor: "rgba(255,45,111,0.3)",
            },
            pressed && styles.pressed,
          ]}
          onPress={onAction}
        >
          <Ionicons name="add" size={15} color={colors.primary} />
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
  ring: {
    width: 72,
    height: 72,
    borderRadius: 36,
    padding: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  icon: {
    flex: 1,
    alignSelf: "stretch",
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 15, fontWeight: "800", textAlign: "center" },
  text: {
    fontSize: 12.5,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 6,
    maxWidth: 260,
  },
  button: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    marginTop: spacing.md,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  buttonText: { fontSize: 11.5, fontWeight: "800" },
  pressed: { opacity: 0.75 },
});
