import React from "react";
import { StyleSheet, View } from "react-native";

import { useTheme } from "../context/ThemeContext";
import { radius, spacing } from "../theme";

type Leading = "avatar" | "thumb" | "icon" | "none";

type Props = {
  /** Number of placeholder cards. */
  count?: number;
  leading?: Leading;
  /** Width of each placeholder line, in order. */
  lines?: (number | `${number}%`)[];
};

const LINE_WIDTHS: (number | `${number}%`)[] = ["55%", "32%"];

/** Shared skeleton list used while a list screen loads. */
export function ListSkeleton({
  count = 3,
  leading = "none",
  lines = LINE_WIDTHS,
}: Props) {
  const { colors } = useTheme();
  const row = leading !== "none";

  return (
    <View style={styles.wrap}>
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
            row && styles.cardRow,
          ]}
        >
          {row ? (
            <View
              style={[
                leading === "thumb" ? styles.thumb : styles.icon,
                { backgroundColor: colors.surface2 },
              ]}
            />
          ) : null}
          <View style={[styles.lines, row && styles.linesFill]}>
            {lines.map((width, lineIndex) => (
              <View
                key={lineIndex}
                style={[
                  styles.line,
                  {
                    width,
                    marginTop: lineIndex === 0 ? 0 : 10,
                    backgroundColor: colors.surface2,
                  },
                ]}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, gap: spacing.md },
  card: {
    alignItems: "flex-end",
    borderRadius: radius.xxl,
    borderWidth: 1,
    padding: spacing.md,
  },
  cardRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: spacing.md,
  },
  icon: { width: 56, height: 56, borderRadius: radius.lg },
  thumb: { width: 52, height: 40, borderRadius: radius.md },
  lines: { alignItems: "flex-end", gap: 8 },
  linesFill: { flex: 1 },
  line: { height: 10, borderRadius: 6 },
});
