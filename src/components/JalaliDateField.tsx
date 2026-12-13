import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "./Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { toFaDigits } from "../utils/format";
import {
  JALALI_MONTHS,
  WEEK_DAYS,
  formatJalaliDate,
  isoToJalali,
  jalaliMonthLength,
  jalaliMonthStartOffset,
  jalaliToISO,
  todayJalali,
} from "../utils/jalali";

interface JalaliDateFieldProps {
  label?: string;
  value: string;
  onChange: (iso: string) => void;
  placeholder?: string;
  hint?: string;
}

export function JalaliDateField({
  label,
  value,
  onChange,
  placeholder = "انتخاب تاریخ",
  hint,
}: JalaliDateFieldProps) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(todayJalali());

  useEffect(() => {
    if (!open) return;
    const picked = value ? isoToJalali(value) : null;
    setView(picked ?? todayJalali());
  }, [open, value]);

  const days = jalaliMonthLength(view.jy, view.jm);
  const offset = jalaliMonthStartOffset(view.jy, view.jm);
  const cells: (number | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: days }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const today = todayJalali();
  const pickedValue = value ? isoToJalali(value) : null;

  const moveMonth = (delta: number) => {
    setView((current) => {
      let jm = current.jm + delta;
      let jy = current.jy;
      if (jm < 1) {
        jm = 12;
        jy -= 1;
      }
      if (jm > 12) {
        jm = 1;
        jy += 1;
      }
      return { jy, jm, jd: 1 };
    });
  };

  const pick = (day: number) => {
    onChange(jalaliToISO(view.jy, view.jm, day));
    setOpen(false);
  };

  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable
        style={({ pressed }) => [styles.field, pressed && styles.pressed]}
        onPress={() => setOpen(true)}
      >
        <Ionicons
          name="calendar-outline"
          size={18}
          color={value ? colors.secondary : colors.muted}
        />
        <Text style={[styles.value, !value && styles.placeholder]}>
          {value ? formatJalaliDate(value) : placeholder}
        </Text>
        {value ? (
          <Pressable
            hitSlop={10}
            onPress={() => onChange("")}
            accessibilityLabel="پاک کردن تاریخ"
          >
            <Ionicons name="close-circle" size={18} color={colors.mutedSoft} />
          </Pressable>
        ) : null}
      </Pressable>

      {open ? (
        <View style={styles.calendar}>
            <View style={styles.calendarHead}>
              <Pressable
                style={styles.navBtn}
                onPress={() => moveMonth(1)}
                accessibilityLabel="ماه بعد"
              >
                <Ionicons name="chevron-back" size={18} color={colors.fg} />
              </Pressable>
              <View style={styles.calendarTitleBlock}>
                <Text style={styles.calendarTitle}>
                  {JALALI_MONTHS[view.jm - 1]} {toFaDigits(view.jy)}
                </Text>
                {hint ? <Text style={styles.calendarHint}>{hint}</Text> : null}
              </View>
              <Pressable
                style={styles.navBtn}
                onPress={() => moveMonth(-1)}
                accessibilityLabel="ماه قبل"
              >
                <Ionicons name="chevron-forward" size={18} color={colors.fg} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEK_DAYS.map((day) => (
                <Text key={day} style={styles.weekDay}>
                  {day.slice(0, 1)}
                </Text>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {cells.map((day, index) => {
                if (day === null) {
                  return <View key={`empty-${index}`} style={styles.dayCell} />;
                }
                const isSelected =
                  !!pickedValue &&
                  pickedValue.jy === view.jy &&
                  pickedValue.jm === view.jm &&
                  pickedValue.jd === day;
                const isToday =
                  today.jy === view.jy && today.jm === view.jm && today.jd === day;
                return (
                  <Pressable
                    key={`${view.jy}-${view.jm}-${day}`}
                    onPress={() => pick(day)}
                    style={[
                      styles.dayCell,
                      isToday && styles.todayCell,
                      isSelected && styles.selectedCell,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isToday && styles.todayText,
                        isSelected && styles.selectedText,
                      ]}
                    >
                      {toFaDigits(day)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

                        <View style={styles.actions}>
              <Pressable
                style={styles.actionBtn}
                onPress={() => {
                  const now = todayJalali();
                  setView({ jy: now.jy, jm: now.jm, jd: 1 });
                }}
              >
                <Ionicons name="today-outline" size={15} color={colors.secondary} />
                <Text style={[styles.actionText, { color: colors.secondary }]}>
                  این ماه
                </Text>
              </Pressable>
              {value ? (
                <Pressable
                  style={styles.actionBtn}
                  onPress={() => {
                    onChange("");
                    setOpen(false);
                  }}
                >
                  <Ionicons name="close-outline" size={15} color={colors.danger} />
                  <Text style={[styles.actionText, { color: colors.danger }]}>
                    پاک کردن
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                style={[styles.actionBtn, { backgroundColor: colors.surface2 }]}
                onPress={() => setOpen(false)}
              >
                <Text style={[styles.actionText, { color: colors.muted }]}>بستن</Text>
              </Pressable>
            </View>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    label: {
      color: colors.muted,
      fontSize: 11.5,
      fontWeight: "700",
      textAlign: "right",
      marginBottom: 6,
    },
    field: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 8,
      minHeight: 46,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      paddingHorizontal: 12,
    },
    pressed: { opacity: 0.85 },
    value: { flex: 1, color: colors.fgSoft, fontSize: 12.5, fontWeight: "700", textAlign: "right" },
    placeholder: { color: colors.muted, fontWeight: "600" },

    calendar: {
      marginTop: spacing.sm,
      backgroundColor: colors.surface2,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      ...shadow.card,
    },
    calendarHead: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
    },
    navBtn: {
      width: 40,
      height: 40,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      alignItems: "center",
      justifyContent: "center",
    },
    calendarTitleBlock: { flex: 1, alignItems: "center" },
    calendarTitle: { color: colors.fg, fontSize: 14, fontWeight: "800" },
    calendarHint: { color: colors.muted, fontSize: 10, marginTop: 1 },

    weekRow: { flexDirection: "row-reverse", marginTop: spacing.md },
    weekDay: {
      flex: 1,
      textAlign: "center",
      color: colors.mutedSoft,
      fontSize: 10.5,
      fontWeight: "700",
    },
    daysGrid: { flexDirection: "row-reverse", flexWrap: "wrap", marginTop: 4 },
    dayCell: {
      width: `${100 / 7}%`,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: radius.md,
    },
    todayCell: {
      borderWidth: 1,
      borderColor: colors.secondary,
    },
    selectedCell: { backgroundColor: colors.primary },
    dayText: { color: colors.fgSoft, fontSize: 12.5, fontWeight: "700" },
    todayText: { color: colors.secondary },
    selectedText: { color: "#0b0b12", fontWeight: "900" },

    actions: { flexDirection: "row-reverse", gap: spacing.sm, marginTop: spacing.sm },
    actionBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingVertical: 9,
      borderRadius: radius.md,
      backgroundColor: colors.primarySoft,
    },
    actionText: { fontSize: 11.5, fontWeight: "800" },
  });
