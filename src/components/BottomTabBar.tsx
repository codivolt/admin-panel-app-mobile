import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "./Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, spacing } from "../theme";

const TABS = [
  { label: "محصولات", screen: "Products", icon: "cube-outline" as const, active: "cube" as const },
  { label: "دسته‌بندی‌ها", screen: "Categories", icon: "folder-outline" as const, active: "folder" as const },
  { label: "خانه", screen: "Dashboard", icon: "home-outline" as const, active: "home" as const },
  { label: "سفارشات", screen: "Orders", icon: "receipt-outline" as const, active: "receipt" as const },
  { label: "کاربران", screen: "Users", icon: "people-outline" as const, active: "people" as const },
  { label: "فروش حضوری", screen: "Pos", icon: "cart-outline" as const, active: "cart" as const },
];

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
        {TABS.map((tab) => {
          const active = currentRoute === tab.screen;
          return (
            <Pressable
              key={tab.screen}
              onPress={() => navigation.navigate(tab.screen)}
              style={styles.tab}
              accessibilityLabel={tab.label}
            >
              <View
                style={[
                  styles.iconWrap,
                  active && { backgroundColor: colors.primarySoft },
                ]}
              >
                <Ionicons
                  name={active ? tab.active : tab.icon}
                  size={20}
                  color={active ? colors.primary : colors.muted}
                />
              </View>
              <Text
                style={[
                  styles.label,
                  { color: active ? colors.primary : colors.muted },
                ]}
              >
                {tab.label}
              </Text>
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
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: spacing.xs,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 9,
    fontWeight: "700",
    textAlign: "center",
  },
});
