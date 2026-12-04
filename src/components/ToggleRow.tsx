import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useTheme } from "../context/ThemeContext";
import { radius, spacing } from "../theme";
import { Text } from "./Typography";

type Props = {
  label: string;
  hint: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

/** Shared "active / inactive" switch row used by the form screens. */
export function ToggleRow({ label, hint, value, onChange }: Props) {
  const { colors } = useTheme();

  return (
    <Pressable
      style={[
        styles.row,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
    >
      <View style={styles.textWrap}>
        <Text style={[styles.label, { color: colors.fgSoft }]}>{label}</Text>
        <Text style={[styles.hint, { color: colors.muted }]}>{hint}</Text>
      </View>
      <View
        style={[
          styles.track,
          { backgroundColor: colors.surface2 },
          value && { backgroundColor: colors.primary },
        ]}
      >
        <View style={[styles.knob, value && styles.knobOn]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  textWrap: { flex: 1 },
  label: { fontSize: 12, fontWeight: "700" },
  hint: { fontSize: 11.5, marginTop: 2 },
  track: {
    width: 44,
    height: 26,
    borderRadius: 13,
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff" },
  knobOn: { transform: [{ translateX: 20 }] },
});
