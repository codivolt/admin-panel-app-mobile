import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "./Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing } from "../theme";

const SIDE_TABS = {
  left: [
    { label: "محصولات", screen: "Products", icon: "cube-outline" as const, active: "cube" as const },
    { label: "دسته‌بندی‌ها", screen: "Categories", icon: "folder-outline" as const, active: "folder" as const },
  ],
  right: [
    { label: "سفارشات", screen: "Orders", icon: "receipt-outline" as const, active: "receipt" as const },
    { label: "کاربران", screen: "Users", icon: "people-outline" as const, active: "people" as const },
    { label: "فروش حضوری", screen: "Pos", icon: "cart-outline" as const, active: "cart" as const },
  ],
};

export function BottomTabBar() {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [currentRoute, setCurrentRoute] = useState<string | undefined>(
    navigation.getCurrentRoute?.()?.name,
  );

  useEffect(() => {
    const unsubscribe = navigation.addListener("state", () => {
      setCurrentRoute(navigation.getCurrentRoute?.()?.name);
    });
    return unsubscribe;
  }, [navigation]);

  const go = (screen: string) => navigation.navigate(screen);
  const homeActive = currentRoute === "Dashboard";

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, spacing.xs),
        },
      ]}
    >
      <View style={styles.row}>
        {SIDE_TABS.left.map((tab) => {
          const active = currentRoute === tab.screen;
          return (
            <Pressable
              key={tab.screen}
              onPress={() => go(tab.screen)}
              style={styles.sideTab}
              accessibilityLabel={tab.label}
            >
              <Ionicons
                name={active ? tab.active : tab.icon}
                size={22}
                color={active ? colors.primary : colors.muted}
              />
              <Text
                style={[
                  styles.sideLabel,
                  { color: active ? colors.primary : colors.muted },
                ]}
              >
                {tab.label}
              </Text>
              {active ? <View style={[styles.dot, { backgroundColor: colors.primary }]} /> : null}
            </Pressable>
          );
        })}

        <View style={styles.centerSlot}>
          <Pressable onPress={() => go("Dashboard")} accessibilityLabel="خانه">
            <LinearGradient
              colors={
                homeActive
                  ? [colors.primary, colors.primary600]
                  : [colors.surface2, colors.surface2]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.centerButton,
                homeActive ? shadow.tint : shadow.card,
                { borderColor: homeActive ? colors.primary : colors.border },
              ]}
            >
              <Ionicons
                name={homeActive ? "home" : "home-outline"}
                size={26}
                color={homeActive ? "#ffffff" : colors.muted}
              />
            </LinearGradient>
          </Pressable>
          <Text
            style={[
              styles.centerLabel,
              { color: homeActive ? colors.primary : colors.muted },
            ]}
          >
            خانه
          </Text>
        </View>

        {SIDE_TABS.right.map((tab) => {
          const active = currentRoute === tab.screen;
          return (
            <Pressable
              key={tab.screen}
              onPress={() => go(tab.screen)}
              style={styles.sideTab}
              accessibilityLabel={tab.label}
            >
              <Ionicons
                name={active ? tab.active : tab.icon}
                size={22}
                color={active ? colors.primary : colors.muted}
              />
              <Text
                style={[
                  styles.sideLabel,
                  { color: active ? colors.primary : colors.muted },
                ]}
              >
                {tab.label}
              </Text>
              {active ? <View style={[styles.dot, { backgroundColor: colors.primary }]} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  sideTab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: spacing.xs,
  },
  sideLabel: {
    fontSize: 10,
    fontWeight: "700",
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
  },
  centerSlot: {
    flex: 1.2,
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
  },
  centerButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -26,
    borderWidth: 1,
    ...shadow.tint,
  },
  centerLabel: {
    fontSize: 10,
    fontWeight: "800",
  },
});
