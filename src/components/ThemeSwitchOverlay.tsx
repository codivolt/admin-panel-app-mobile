import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing } from "../theme";
import { Text } from "./Typography";

/**
 * Full-screen indicator shown while the theme is switching.
 * Repainting the whole tree on a real device takes a moment, so the user
 * gets a clear "something is happening" state until it is done.
 */
export function ThemeSwitchOverlay() {
  const { colors, isSwitching } = useTheme();

  if (!isSwitching) return null;

  return (
    <View
      style={[styles.backdrop, { backgroundColor: colors.overlay }]}
      pointerEvents="auto"
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
          shadow.card,
        ]}
      >
        <ActivityIndicator size="small" color={colors.primary} />
        <View style={styles.textWrap}>
          <Text style={[styles.title, { color: colors.fg }]}>
            در حال تغییر پوسته…
          </Text>
          <Text style={[styles.hint, { color: colors.muted }]}>
            چند لحظه صبر کنید
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    elevation: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: spacing.md,
    minWidth: 210,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
  },
  textWrap: { alignItems: "flex-end" },
  title: { fontSize: 13, fontWeight: "800" },
  hint: { fontSize: 11, fontWeight: "600", marginTop: 2 },
});
