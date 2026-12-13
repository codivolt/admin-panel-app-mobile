import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { useTheme } from "../context/ThemeContext";
import { radius, spacing } from "../theme";
import { Text } from "./Typography";

type Props = {
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
  busy?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
};

/** Shared inline "are you sure?" bar shown inside a list card. */
export function ConfirmDeleteBar({
  message,
  onCancel,
  onConfirm,
  busy = false,
  confirmLabel = "حذف",
  cancelLabel = "انصراف",
}: Props) {
  const { colors } = useTheme();

  return (
    <View style={[styles.wrap, { borderTopColor: colors.border }]}>
      <View style={styles.textRow}>
        <Ionicons name="alert-circle" size={16} color={colors.danger} />
        <Text style={[styles.message, { color: colors.fgSoft }]}>{message}</Text>
      </View>
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: colors.danger },
            pressed && !busy && styles.buttonPressed,
            busy && styles.buttonBusy,
          ]}
          onPress={onConfirm}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={[styles.buttonText, { color: "#fff" }]}>
              {confirmLabel}
            </Text>
          )}
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: colors.surface2,
              borderWidth: 1,
              borderColor: colors.border,
            },
            pressed && !busy && styles.buttonPressed,
            busy && styles.buttonBusy,
          ]}
          onPress={onCancel}
          disabled={busy}
        >
          <Text style={[styles.buttonText, { color: colors.muted }]}>
            {cancelLabel}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  textRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
  },
  message: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: "700",
    textAlign: "right",
  },
  actions: { flexDirection: "row-reverse", gap: spacing.sm },
  button: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 9,
    borderRadius: radius.md,
  },
  buttonPressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  buttonBusy: { opacity: 0.55 },
  buttonText: { fontSize: 11.5, fontWeight: "800" },
});
