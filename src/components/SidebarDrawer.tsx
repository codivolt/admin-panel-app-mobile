import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "./Typography";
import { useAuth } from "../context/AuthContext";
import { useSidebar } from "../context/SidebarContext";
import { useTheme } from "../context/ThemeContext";
import { radius, spacing, splashGradient } from "../theme";

interface Item {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  screen: string;
}

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "منوی اصلی",
    items: [
      { label: "داشبورد", icon: "grid-outline", screen: "Dashboard" },
      { label: "اعلان‌ها", icon: "notifications-outline", screen: "Notifications" },
      { label: "مغازه‌ها", icon: "storefront-outline", screen: "Stores" },
    ],
  },
  {
    title: "فروشگاه",
    items: [
      { label: "دسته‌بندی‌ها", icon: "folder-outline", screen: "Categories" },
      { label: "برندها", icon: "business-outline", screen: "Brands" },
      { label: "انبارها", icon: "archive-outline", screen: "Warehouses" },
      { label: "محصولات", icon: "cube-outline", screen: "Products" },
      { label: "محصولات ویژه", icon: "star-outline", screen: "FeaturedProducts" },
      { label: "فروش حضوری", icon: "cart-outline", screen: "Pos" },
      { label: "سفارش‌ها", icon: "receipt-outline", screen: "Orders" },
      { label: "کدهای تخفیف", icon: "pricetag-outline", screen: "Discounts" },
      { label: "روش‌های ارسال", icon: "car-outline", screen: "Delivery" },
      { label: "روش‌های پرداخت", icon: "card-outline", screen: "Payments" },
    ],
  },
  {
    title: "محتوا و مدیریت",
    items: [
      { label: "مقالات", icon: "document-text-outline", screen: "Articles" },
      { label: "کاربران", icon: "people-outline", screen: "Users" },
      { label: "معرفی دوستان", icon: "gift-outline", screen: "Referral" },
      { label: "گزارش‌ها", icon: "shield-checkmark-outline", screen: "AuditLogs" },
      { label: "دسترسی‌ها", icon: "key-outline", screen: "Permissions" },
      { label: "همه بخش‌ها", icon: "apps-outline", screen: "More" },
    ],
  },
];

export function SidebarContent() {
  const { close } = useSidebar();
  const { logout } = useAuth();
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const go = (screen: string) => {
    navigation.navigate(screen);
    close();
  };

  const handleLogout = () => {
    close();
    void logout();
  };

  const s = createStyles(colors);

  return (
    <View style={[s.drawer, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={splashGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={s.splash}
      />
      <View style={s.brand}>
        <Ionicons name="shield-checkmark" size={30} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text display style={s.brandName}>رولچی</Text>
          <Text style={s.brandSub}>پنل مدیریت</Text>
        </View>
        <Pressable
          hitSlop={8}
          accessibilityRole="button"
          onPress={close}
          style={({ pressed }) => [s.closeBtn, pressed && s.closeBtnPressed]}
        >
          <Ionicons name="close" size={20} color={colors.muted} />
        </Pressable>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        {GROUPS.map((group) => (
          <View key={group.title} style={s.group}>
            <Text style={s.groupTitle}>{group.title}</Text>
            {group.items.map((item) => (
              <Pressable
                key={item.screen}
                style={({ pressed }) => [s.item, pressed && { opacity: 0.7 }]}
                onPress={() => go(item.screen)}
              >
                <View style={s.itemIcon}>
                  <Ionicons name={item.icon} size={18} color={colors.primary} />
                </View>
                <Text style={s.itemText}>{item.label}</Text>
                <Ionicons name="chevron-back" size={16} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>

      <Pressable
        style={[s.logout, { marginBottom: insets.bottom + spacing.md }]}
        onPress={handleLogout}
      >
        <View style={s.logoutIcon}>
          <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        </View>
        <Text style={s.logoutText}>خروج از حساب</Text>
      </Pressable>
    </View>
  );
}

const createStyles = (colors: ReturnType<typeof useTheme>["colors"]) =>
  StyleSheet.create({
    drawer: {
      width: 300,
      backgroundColor: colors.surface,
      borderTopRightRadius: radius.xxl,
      borderBottomRightRadius: radius.xxl,
      overflow: "hidden",
      flex: 1,
    },
    splash: { height: 2 },
    brand: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      padding: spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    logo: {
      width: 44,
      height: 44,
      borderRadius: radius.lg,
      alignItems: "center",
      justifyContent: "center",
    },
    brandName: { fontSize: 20, color: colors.fg },
    brandSub: { color: colors.muted, fontSize: 11, marginTop: 1 },
    closeBtn: {
      width: 36,
      height: 36,
      borderRadius: radius.md,
      backgroundColor: "transparent",
      alignItems: "center",
      justifyContent: "center",
    },
    closeBtnPressed: { opacity: 0.55, transform: [{ scale: 0.92 }] },
    content: { padding: spacing.md, paddingBottom: spacing.xxl },
    scroll: { flex: 1 },
    group: { marginBottom: spacing.lg },
    groupTitle: {
      color: colors.mutedSoft,
      fontSize: 11,
      fontWeight: "700",
      marginBottom: spacing.sm,
      paddingHorizontal: spacing.sm,
    },
    item: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.sm,
      borderRadius: radius.lg,
    },
    itemIcon: {
      width: 32,
      height: 32,
      borderRadius: radius.md,
      backgroundColor: "transparent",
      alignItems: "center",
      justifyContent: "center",
    },
    itemText: { flex: 1, color: colors.fg, fontSize: 14, fontWeight: "600" },
    logout: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.md,
      marginHorizontal: spacing.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.sm,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.dangerBg,
      backgroundColor: colors.dangerBg,
    },
    logoutIcon: {
      width: 32,
      height: 32,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.dangerBg,
    },
    logoutText: { flex: 1, color: colors.danger, fontSize: 14, fontWeight: "700" },
  });