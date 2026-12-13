import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "./Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, spacing, type ThemeColors } from "../theme";

interface Tab {
  label: string;
  /** Long form, used for screen readers and for wide layouts. */
  fullLabel: string;
  screen: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: keyof typeof Ionicons.glyphMap;
}

const TABS: Tab[] = [
  { label: "محصولات", fullLabel: "محصولات", screen: "Products", icon: "cube-outline", active: "cube" },
  { label: "دسته‌ها", fullLabel: "دسته‌بندی‌ها", screen: "Categories", icon: "folder-outline", active: "folder" },
  { label: "خانه", fullLabel: "داشبورد", screen: "Dashboard", icon: "home-outline", active: "home" },
  { label: "سفارش‌ها", fullLabel: "سفارشات", screen: "Orders", icon: "receipt-outline", active: "receipt" },
  { label: "کاربران", fullLabel: "کاربران", screen: "Users", icon: "people-outline", active: "people" },
  { label: "فروش", fullLabel: "فروش حضوری", screen: "Pos", icon: "cart-outline", active: "cart" },
];

const HOME_INDEX = TABS.findIndex((tab) => tab.screen === "Dashboard");
const CHIP_INSET = 3;

/** Box of a tab inside the row, as reported by onLayout. */
interface Cell {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function BottomTabBar() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [activeIndex, setActiveIndex] = useState(HOME_INDEX);
  const [cells, setCells] = useState<Cell[]>([]);

  const shift = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);

  const measure = useCallback((index: number, cell: Cell) => {
    setCells((prev) => {
      const current = prev[index];
      if (
        current &&
        current.x === cell.x &&
        current.y === cell.y &&
        current.width === cell.width &&
        current.height === cell.height
      ) {
        return prev;
      }
      const next = [...prev];
      next[index] = cell;
      return next;
    });
  }, []);

  useEffect(() => {
    const sync = () => {
      const index = TABS.findIndex((tab) => tab.screen === navigation.getCurrentRoute?.()?.name);
      // Child screens (forms, details) keep their owning tab selected.
      if (index >= 0) setActiveIndex(index);
    };

    sync();
    return navigation.addListener("state", sync);
  }, [navigation]);

  // Driven by the rendered cell, so it tracks the tab wherever the row starts
  // from — the web build lays this row out right-to-left.
  const cell = cells[activeIndex];
  const chipWidth = cell ? Math.max(cell.width - CHIP_INSET * 2, 0) : 0;
  const target = cell ? cell.x + CHIP_INSET : 0;

  useEffect(() => {
    if (!cell) return;
    if (!placed.current) {
      placed.current = true;
      shift.setValue(target);
      return;
    }
    Animated.spring(shift, {
      toValue: target,
      useNativeDriver: true,
      friction: 8,
      tension: 110,
      restDisplacementThreshold: 0.15,
      restSpeedThreshold: 0.15,
    }).start();
  }, [target, cell, shift]);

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
      <View style={styles.row} accessibilityRole="tabBar">
        {cell && chipWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.chip,
              {
                width: chipWidth,
                height: cell.height,
                top: cell.y,
                transform: [{ translateX: shift }],
                backgroundColor: colors.primarySoft,
                borderColor: isDark ? "rgba(255,45,111,0.30)" : "rgba(255,45,111,0.22)",
              },
            ]}
          />
        )}

        {TABS.map((tab, index) => (
          <TabButton
            key={tab.screen}
            tab={tab}
            active={index === activeIndex}
            colors={colors}
            onMeasure={(next) => measure(index, next)}
            onPress={() => navigation.navigate(tab.screen)}
          />
        ))}
      </View>
    </View>
  );
}

interface TabButtonProps {
  tab: Tab;
  active: boolean;
  colors: ThemeColors;
  onMeasure: (cell: Cell) => void;
  onPress: () => void;
}

function TabButton({ tab, active, colors, onMeasure, onPress }: TabButtonProps) {
  const pop = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(pop, {
      toValue: active ? 1 : 0,
      useNativeDriver: true,
      friction: 9,
      tension: 150,
    }).start();
  }, [active, pop]);

  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });

  return (
    <Pressable
      onPress={onPress}
      style={styles.tab}
      onLayout={(event) => onMeasure(event.nativeEvent.layout)}
      accessibilityRole="tab"
      accessibilityLabel={tab.fullLabel}
      accessibilityState={{ selected: active }}
    >
      {({ pressed }) => (
        <View style={[styles.tabInner, pressed && styles.pressed]}>
          <View style={styles.iconBox}>
            <Animated.View
              style={[
                styles.iconLayer,
                {
                  opacity: pop.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                  transform: [{ scale }],
                },
              ]}
            >
              <Ionicons name={tab.icon} size={20} color={colors.muted} />
            </Animated.View>
            <Animated.View style={[styles.iconLayer, { opacity: pop, transform: [{ scale }] }]}>
              <Ionicons name={tab.active} size={20} color={colors.primary} />
            </Animated.View>
          </View>
          <Text
            numberOfLines={1}
            style={[
              styles.label,
              {
                color: active ? colors.primary : colors.mutedSoft,
                fontWeight: active ? "700" : "500",
              },
            ]}
          >
            {tab.label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: 1,
    paddingTop: spacing.xs + 2,
    paddingHorizontal: spacing.xs,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: -6 },
    shadowRadius: 14,
    elevation: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  chip: {
    position: "absolute",
    left: 0,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  tab: {
    flex: 1,
    // Without this the web build will not shrink a tab below its label's
    // intrinsic width and the row overflows the viewport.
    minWidth: 0,
  },
  tabInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: 2,
  },
  pressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
  iconBox: {
    width: 34,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  iconLayer: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 9,
    maxWidth: "100%",
    textAlign: "center",
  },
});
