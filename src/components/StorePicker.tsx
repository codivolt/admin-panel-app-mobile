import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Store } from "../api/types";
import { Text } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import {
  radius,
  shadow,
  spacing,
  splashGradient,
  type ThemeColors,
} from "../theme";

interface Props {
  stores: Store[];
  onSelect: (store: Store) => Promise<void>;
  selecting?: boolean;
}

export function StorePicker({ stores, onSelect, selecting }: Props) {
  const { colors, isDark, toggle } = useTheme();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={isDark ? ["#1a0a12", colors.bg] : ["#FFF2F6", colors.bg]}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={splashGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.topSplash, { top: insets.top }]}
      />
      <View style={styles.glow1} />
      <View style={styles.glow2} />

      <Pressable
        style={[styles.themeToggle, { top: insets.top + 12 }]}
        onPress={toggle}
        accessibilityLabel={isDark ? "حالت روشن" : "حالت تاریک"}
      >
        <Ionicons
          name={isDark ? "sunny-outline" : "moon-outline"}
          size={18}
          color={colors.muted}
        />
      </Pressable>

      <View style={[styles.inner, { paddingTop: insets.top + 24 }]}>
        <View style={styles.brandBlock}>
          <View style={styles.logoRing}>
            <View style={styles.logoInner}>
              <Ionicons name="storefront" size={34} color={colors.primary} />
            </View>
          </View>
          <Text display style={styles.brand}>
            انتخاب مغازه
          </Text>
          <Text style={styles.brandSub}>مغازهٔ فعال خود را برای ادامه انتخاب کنید</Text>
        </View>

        <View style={styles.card}>
          <LinearGradient
            colors={[colors.primary, colors.accent]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0, y: 0 }}
            style={styles.cardRim}
          />
          <Text display style={styles.cardTitle}>
            مغازه‌ها
          </Text>
          <Text style={styles.cardSub}>
            {stores.length
              ? "یکی از مغازه‌های زیر را انتخاب کنید"
              : "هیچ مغازه‌ای یافت نشد"}
          </Text>

          {stores.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="storefront-outline" size={40} color={colors.mutedSoft} />
              <Text style={styles.emptyText}>هیچ مغازه‌ای ثبت نشده است.</Text>
            </View>
          ) : (
            <ScrollView style={styles.listScroll} contentContainerStyle={styles.list}>
              {stores.map((store) => (
                <Pressable
                  key={store.id}
                  onPress={() => onSelect(store)}
                  disabled={selecting}
                  style={({ pressed }) => [
                    styles.item,
                    {
                      backgroundColor: pressed ? colors.surface2 : colors.surface,
                      borderColor: colors.border,
                      opacity: selecting ? 0.6 : 1,
                    },
                  ]}
                >
                  <View style={styles.itemIcon}>
                    <Ionicons name="storefront-outline" size={20} color={colors.primary} />
                  </View>
                  <View style={styles.itemBody}>
                    <Text style={styles.itemText}>{store.name}</Text>
                    {store.code ? (
                      <Text style={styles.itemCode}>{store.code}</Text>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-back" size={18} color={colors.muted} />
                </Pressable>
              ))}
            </ScrollView>
          )}

          {selecting ? (
            <ActivityIndicator color={colors.primary} style={styles.spinner} />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    themeToggle: {
      position: "absolute",
      left: spacing.lg,
      width: 38,
      height: 38,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 10,
    },
    inner: {
      flex: 1,
      justifyContent: "center",
      padding: spacing.xl,
    },
    topSplash: {
      position: "absolute",
      left: 0,
      right: 0,
      height: 2,
    },
    glow1: {
      position: "absolute",
      top: -60,
      right: -60,
      width: 220,
      height: 220,
      borderRadius: 110,
      backgroundColor: "rgba(255,45,111,0.12)",
    },
    glow2: {
      position: "absolute",
      bottom: -40,
      left: -50,
      width: 180,
      height: 180,
      borderRadius: 90,
      backgroundColor: "rgba(34,211,238,0.08)",
    },
    brandBlock: {
      alignItems: "center",
      marginBottom: spacing.xxl,
    },
    logoRing: {
      width: 88,
      height: 88,
      borderRadius: 28,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: spacing.md,
      ...shadow.tint,
    },
    logoInner: {
      width: 72,
      height: 72,
      borderRadius: 22,
      backgroundColor: colors.surface2,
      alignItems: "center",
      justifyContent: "center",
    },
    brand: {
      fontSize: 34,
      lineHeight: 42,
    },
    brandSub: {
      color: colors.muted,
      fontSize: 14,
      marginTop: 4,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.xl,
      overflow: "hidden",
      ...shadow.card,
    },
    cardRim: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 2,
      opacity: 0.9,
    },
    cardTitle: {
      fontSize: 22,
      lineHeight: 28,
    },
    cardSub: {
      color: colors.muted,
      fontSize: 13,
      marginTop: 4,
      marginBottom: spacing.lg,
    },
    list: {
      gap: spacing.sm,
    },
    listScroll: {
      flexGrow: 0,
      maxHeight: 300,
    },
    item: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.md,
      borderWidth: 1,
      borderRadius: radius.lg,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.md,
    },
    itemIcon: {
      width: 40,
      height: 40,
      borderRadius: radius.md,
      backgroundColor: colors.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    itemBody: {
      flex: 1,
    },
    itemText: {
      fontFamily: "Vazirmatn_600SemiBold",
      fontSize: 16,
      color: colors.fg,
      textAlign: "right",
    },
    itemCode: {
      fontFamily: "Vazirmatn_400Regular",
      fontSize: 12,
      color: colors.muted,
      marginTop: 2,
      textAlign: "right",
    },
    emptyBox: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: spacing.xxl,
      gap: spacing.sm,
    },
    emptyText: {
      color: colors.muted,
      fontSize: 13,
      textAlign: "center",
    },
    spinner: {
      marginTop: spacing.md,
    },
  });
