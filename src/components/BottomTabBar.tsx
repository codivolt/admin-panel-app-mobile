import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "./Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, spacing } from "../theme";

const TABS: { label: string; screen: string; icon: keyof typeof Ionicons.glyphMap; active: keyof typeof Ionicons.glyphMap }[] = [
  { label: "خانه", screen: "Dashboard", icon: "home-outline", active: "home" },
  { label: "محصولات", screen: "Products", icon: "cube-outline", active: "cube" },
  { label: "دسته‌بندی‌ها", screen: "Categories", icon: "folder-outline", active: "folder" },
  { label: "سفارشات", screen: "Orders", icon: "receipt-outline", active: "receipt" },
  { label: "کاربران", screen: "Users", icon: "people-outline", active: "people" },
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
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, spacing.sm),
        },
      ]}
    >
      {TABS.map((tab) => {
        const active = currentRoute === tab.screen;
        return (
          <Pressable
            key={tab.screen}
            onPress={() => navigation.navigate(tab.screen)}
            style={styles.tab}
            accessibilityLabel={tab.label}
          >
            <Ionicons
              name={active ? tab.active : tab.icon}
              size={22}
              color={active ? colors.primary : colors.muted}
            />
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
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingVertical: 4,
  },
  label: {
    fontSize: 10,
    fontWeight: "700",
  },
});
