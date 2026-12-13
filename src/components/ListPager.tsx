import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useTheme } from "../context/ThemeContext";
import { radius, spacing } from "../theme";
import { toFaDigits } from "../utils/format";
import { Text } from "./Typography";

type Props = {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  /**
   * "compact" -> قبلی [x از y] بعدی
   * "rich"    -> دکمه‌های آیکونی با عنوان و بازه در وسط
   */
  variant?: "compact" | "rich";
  /** Secondary line under the page title (rich variant). */
  infoText?: string;
  showChevrons?: boolean;
};

/** Shared pagination bar used by every list screen. */
export function ListPager({
  page,
  pageCount,
  onChange,
  variant = "compact",
  infoText,
  showChevrons = false,
}: Props) {
  const { colors } = useTheme();

  if (pageCount <= 1) return null;

  const atStart = page <= 1;
  const atEnd = page >= pageCount;

  if (variant === "rich") {
    return (
      <View
        style={[
          styles.rich,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Pressable
          disabled={atStart}
          onPress={() => onChange(page - 1)}
          style={[
            styles.richBtn,
            { backgroundColor: colors.surface2, borderColor: colors.border },
            atStart && styles.disabled,
          ]}
        >
          <Ionicons
            name="chevron-forward"
            size={15}
            color={atStart ? colors.mutedSoft : colors.fg}
          />
          <Text
            style={[styles.richBtnText, { color: atStart ? colors.mutedSoft : colors.fg }]}
          >
            قبلی
          </Text>
        </Pressable>

        <View style={styles.info}>
          <Text style={[styles.title, { color: colors.fg }]}>
            صفحه {toFaDigits(page)} از {toFaDigits(pageCount)}
          </Text>
          {infoText ? (
            <Text style={[styles.infoText, { color: colors.muted }]}>
              {infoText}
            </Text>
          ) : null}
          <View style={[styles.track, { backgroundColor: colors.border }]}>
            <LinearGradient
              colors={[colors.primary, colors.accent]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[
                styles.fill,
                { width: `${Math.round((page / pageCount) * 100)}%` },
              ]}
            />
          </View>
        </View>

        <Pressable
          disabled={atEnd}
          onPress={() => onChange(page + 1)}
          style={[
            styles.richBtn,
            { backgroundColor: colors.surface2, borderColor: colors.border },
            atEnd && styles.disabled,
          ]}
        >
          <Text
            style={[styles.richBtnText, { color: atEnd ? colors.mutedSoft : colors.fg }]}
          >
            بعدی
          </Text>
          <Ionicons
            name="chevron-back"
            size={15}
            color={atEnd ? colors.mutedSoft : colors.fg}
          />
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.compact}>
      <Pressable
        disabled={atStart}
        onPress={() => onChange(page - 1)}
        style={[
          styles.pageBtn,
          { backgroundColor: colors.surface2, borderColor: colors.border },
          atStart && styles.disabled,
        ]}
      >
        {showChevrons ? (
          <Ionicons name="chevron-forward" size={16} color={colors.fg} />
        ) : null}
        <Text style={[styles.pageBtnText, { color: colors.fg }]}>قبلی</Text>
      </Pressable>

      <Text style={[styles.compactInfo, { color: colors.muted }]}>
        {toFaDigits(page)} از {toFaDigits(pageCount)}
      </Text>

      <Pressable
        disabled={atEnd}
        onPress={() => onChange(page + 1)}
        style={[
          styles.pageBtn,
          { backgroundColor: colors.surface2, borderColor: colors.border },
          atEnd && styles.disabled,
        ]}
      >
        <Text style={[styles.pageBtnText, { color: colors.fg }]}>بعدی</Text>
        {showChevrons ? (
          <Ionicons name="chevron-back" size={16} color={colors.fg} />
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  compact: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 10,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  pageBtn: {
    minHeight: 44,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  pageBtnText: { fontSize: 12, fontWeight: "700" },
  compactInfo: { fontSize: 12, fontWeight: "700" },
  rich: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
  },
  richBtn: {
    minHeight: 44,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  richBtnText: { fontSize: 12, fontWeight: "800" },
  info: { flex: 1, alignItems: "center" },
  title: { fontSize: 12, fontWeight: "800" },
  infoText: { fontSize: 10.5, fontWeight: "600", marginTop: 2 },
  track: {
    width: "72%",
    height: 4,
    borderRadius: radius.full,
    overflow: "hidden",
    marginTop: 6,
  },
  fill: { height: "100%", borderRadius: radius.full },
  disabled: { opacity: 0.5 },
});
