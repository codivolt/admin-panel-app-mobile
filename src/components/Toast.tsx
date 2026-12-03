import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "./Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

type ToastKind = "error" | "success" | "info";

type ToastItem = { id: number; message: string; kind: ToastKind };

type Listener = (item: ToastItem) => void;

let listener: Listener | null = null;
let nextId = 0;

function push(message: string, kind: ToastKind) {
  const text = message?.trim();
  if (!text) return;
  const item: ToastItem = { id: ++nextId, message: text.slice(0, 240), kind };
  if (listener) listener(item);
}

export const toast = {
  error: (message: string) => push(message, "error"),
  success: (message: string) => push(message, "success"),
  info: (message: string) => push(message, "info"),
};

type ToastedError = { toasted?: boolean };

/**
 * Shows an error as a toast. API failures already toast themselves (and are
 * marked), so a screen that catches and forwards the error does not double it.
 */
export function notifyError(error: unknown) {
  if ((error as ToastedError)?.toasted) return;
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string" && error.trim()
        ? error
        : "خطای نامشخص رخ داد";
  toast.error(message);
}

function Bubble({
  item,
  onDone,
}: {
  item: ToastItem;
  onDone: (id: number) => void;
}) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const anim = useRef(new Animated.Value(0)).current;

  const meta = {
    error: { color: colors.danger, icon: "alert-circle" as const },
    success: { color: colors.success, icon: "checkmark-circle" as const },
    info: { color: colors.secondary, icon: "information-circle" as const },
  }[item.kind];

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 180,
      useNativeDriver: false,
    }).start();
    const timer = setTimeout(() => {
      Animated.timing(anim, {
        toValue: 0,
        duration: 160,
        useNativeDriver: false,
      }).start(() => onDone(item.id));
    }, 3800);
    return () => clearTimeout(timer);
  }, [anim, item.id, onDone]);

  return (
    <Animated.View
      style={[
        styles.bubble,
        {
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-14, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={[styles.accent, { backgroundColor: meta.color }]} />
      <Ionicons name={meta.icon} size={17} color={meta.color} />
      <Text style={styles.message}>{item.message}</Text>
      <Pressable hitSlop={10} onPress={() => onDone(item.id)}>
        <Ionicons name="close" size={15} color={colors.muted} />
      </Pressable>
    </Animated.View>
  );
}

export function ToastHost() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = createStyles(colors);
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    listener = (item) => setItems((prev) => [...prev.slice(-2), item]);
    return () => {
      listener = null;
    };
  }, []);

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  if (items.length === 0) return null;

  return (
    <View style={[styles.host, { top: insets.top + spacing.sm }]}>
      {items.map((item) => (
        <Bubble key={item.id} item={item} onDone={remove} />
      ))}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    host: {
      position: "absolute",
      left: 12,
      right: 12,
      zIndex: 999,
      elevation: 20,
      gap: spacing.sm,
      pointerEvents: "box-none",
    },
    bubble: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.surface2,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 11,
      paddingHorizontal: 12,
      overflow: "hidden",
      ...shadow.card,
    },
    accent: {
      position: "absolute",
      right: 0,
      top: 0,
      bottom: 0,
      width: 3,
    },
    message: {
      flex: 1,
      color: colors.fg,
      fontSize: 12,
      lineHeight: 19,
      fontWeight: "600",
      textAlign: "right",
    },
  });
