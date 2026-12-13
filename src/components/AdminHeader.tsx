import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { AppState, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getUnreadNotificationCount } from "../api/client";

import { Text } from "./Typography";
import { BackButton } from "./BackButton";
import { useSidebar } from "../context/SidebarContext";
import { useStore } from "../context/StoreContext";
import { useTheme } from "../context/ThemeContext";
import { toFaDigits } from "../utils/format";
import {
  radius,
  spacing,
  splashGradient,
  type ThemeColors,
} from "../theme";

interface AdminHeaderProps {
  title: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  showBack?: boolean;
}

/** Unread-count poll cadence and the ceiling for exponential backoff. */
const POLL_INTERVAL = 45_000;
const MAX_BACKOFF = 5 * 60_000;

export function AdminHeader({
  title,
  subtitle,
  icon,
  showBack = false,
}: AdminHeaderProps) {
  const { colors, isDark, toggle } = useTheme();
  const sidebar = useSidebar();
  const navigation = useNavigation<any>();
  const { selectedStore } = useStore();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const styles = createStyles(colors);
  const [unread, setUnread] = useState(0);

  // Poll the unread count only while the header is focused and the app is in
  // the foreground. 401/403 stop the poll entirely and repeated failures back
  // off instead of hammering the API (and the toast) every 45 seconds.
  useEffect(() => {
    if (!isFocused) return;

    let cancelled = false;
    let stopped = false;
    let backgrounded = AppState.currentState !== "active";
    let failures = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = () => {
      if (cancelled || stopped) return;
      if (timer) clearTimeout(timer);
      const delay =
        failures > 0
          ? Math.min(POLL_INTERVAL * 2 ** Math.min(failures, 3), MAX_BACKOFF)
          : POLL_INTERVAL;
      timer = setTimeout(tick, delay);
    };

    const tick = async () => {
      if (cancelled || stopped || backgrounded) return;
      try {
        const count = await getUnreadNotificationCount(true);
        if (cancelled) return;
        failures = 0;
        setUnread(count);
      } catch (error) {
        if (cancelled) return;
        const status = (error as { status?: number }).status;
        if (status === 401 || status === 403) {
          // Session/permission problem: the app handles it elsewhere; do not
          // keep polling or toast in the background.
          stopped = true;
          return;
        }
        failures += 1;
      }
      schedule();
    };

    void tick();

    const subscription = AppState.addEventListener("change", (state) => {
      backgrounded = state !== "active";
      if (backgrounded) {
        if (timer) clearTimeout(timer);
        timer = undefined;
      } else if (!cancelled && !stopped) {
        void tick();
      }
    });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      subscription.remove();
    };
  }, [isFocused]);

  return (
    <View style={styles.wrap}>
      <View style={{ height: insets.top, backgroundColor: colors.bg }} />
      <LinearGradient
        colors={[colors.surface, colors.bg]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.deco, { backgroundColor: colors.primarySoft }]} />
      <View style={[styles.decoAlt, { backgroundColor: colors.secondarySoft }]} />
      <LinearGradient
        colors={splashGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.splash}
      />
      <View style={styles.header}>
        <View style={styles.toolbar}>
          {showBack ? <BackButton onPress={() => navigation.goBack()} /> : null}
          <View style={styles.spacer} />
          <Pressable
            hitSlop={6}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
            onPress={() => navigation.navigate("Notifications")}
            accessibilityLabel="اعلان‌ها"
          >
            <Ionicons name="notifications-outline" size={19} color={colors.fgSoft} />
            {unread > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unread > 99 ? "99+" : toFaDigits(unread)}
                </Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable
            hitSlop={6}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
            onPress={toggle}
            accessibilityLabel={isDark ? "حالت روشن" : "حالت تاریک"}
          >
            <Ionicons
              name={isDark ? "sunny-outline" : "moon-outline"}
              size={19}
              color={colors.fgSoft}
            />
          </Pressable>
          <Pressable
            hitSlop={6}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
            onPress={sidebar.toggle}
            accessibilityLabel="منو"
          >
            <Ionicons name="menu" size={20} color={colors.fg} />
          </Pressable>
        </View>

        <View style={styles.titleRow}>
          <LinearGradient
            colors={[colors.primary, colors.primary600]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.pageIcon}
          >
            <View style={styles.pageIconInner}>
              <Ionicons name={icon} size={23} color="#ffffff" />
            </View>
          </LinearGradient>
          <View style={styles.titleWrap}>
            <Text display style={styles.title}>
              {title}
            </Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            {selectedStore ? (
              <Pressable onPress={() => navigation.navigate("Stores")}>
                <Text style={styles.subtitle}>
                  مغازه فعال: {selectedStore.name}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      backgroundColor: colors.bg,
      borderBottomWidth: 0.5,
      borderBottomColor: colors.border,
      overflow: "hidden",
    },
    deco: {
      position: "absolute",
      top: -40,
      left: -30,
      width: 120,
      height: 120,
      borderRadius: 60,
      opacity: 0.6,
    },
    decoAlt: {
      position: "absolute",
      bottom: -60,
      right: -40,
      width: 140,
      height: 140,
      borderRadius: 70,
      opacity: 0.5,
    },
    splash: {
      height: 2.5,
    },
    header: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.xs,
      paddingBottom: spacing.md,
      gap: spacing.sm,
    },
    toolbar: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      minHeight: 36,
    },
    spacer: { flex: 1 },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
    },
    titleWrap: {
      flex: 1,
      minWidth: 0,
      flexShrink: 1,
    },
    pageIcon: {
      width: 46,
      height: 46,
      borderRadius: radius.xl,
      flexShrink: 0,
      shadowColor: colors.primary,
      shadowOpacity: 0.35,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: 5,
    },
    pageIconInner: {
      width: 46,
      height: 46,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontSize: 24,
      lineHeight: 28,
      letterSpacing: -0.4,
      flexShrink: 1,
    },
    subtitle: {
      color: colors.muted,
      fontSize: 12,
      marginTop: 2,
      flexShrink: 1,
    },
    backBtn: {
      width: 38,
      height: 38,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    iconBtn: {
      width: 38,
      height: 38,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    iconBtnPressed: { opacity: 0.6, transform: [{ scale: 0.94 }] },
    badge: {
      position: "absolute",
      top: -4,
      left: -4,
      minWidth: 17,
      height: 17,
      paddingHorizontal: 4,
      borderRadius: 9,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 2,
      borderColor: colors.bg,
    },
    badgeText: { color: "#0b0b12", fontSize: 9, fontWeight: "900" },
  });
