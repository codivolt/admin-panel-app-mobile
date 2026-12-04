import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getUnreadNotificationCount } from "../api/client";

import { Text } from "./Typography";
import { BackButton } from "./BackButton";
import { useSidebar } from "../context/SidebarContext";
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

export function AdminHeader({
  title,
  subtitle,
  icon,
  showBack = false,
}: AdminHeaderProps) {
  const { colors, isDark, toggle } = useTheme();
  const sidebar = useSidebar();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const styles = createStyles(colors);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const count = await getUnreadNotificationCount();
        if (mounted) setUnread(count);
      } catch {
        // ignore; the bell just shows no badge
      }
    };
    load();
    const interval = setInterval(load, 45_000);
    const unsubscribe = navigation.addListener?.("focus", load);
    return () => {
      mounted = false;
      clearInterval(interval);
      unsubscribe?.();
    };
  }, [navigation]);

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
            style={styles.iconBtn}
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
            style={styles.iconBtn}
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
            style={styles.iconBtn}
            onPress={sidebar.toggle}
            accessibilityLabel="منو"
          >
            <Ionicons name="menu" size={20} color={colors.fg} />
          </Pressable>
        </View>

        <View style={styles.titleRow}>
          <View style={styles.pageIcon}>
            <Ionicons name={icon} size={26} color={colors.primary} />
          </View>
          <View style={styles.titleWrap}>
            <Text display style={styles.title}>
              {title}
            </Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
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
      borderRadius: radius.lg,
      overflow: "hidden",
      flexShrink: 0,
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
      backgroundColor: "transparent",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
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
