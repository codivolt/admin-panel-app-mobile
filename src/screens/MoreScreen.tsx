import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AdminHeader } from "../components/AdminHeader";
import { IconBadge } from "../components/IconBadge";
import { Text } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

interface MenuItem {
  name: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: "primary" | "secondary" | "success" | "accent" | "info" | "muted";
}

const GROUPS: { title: string; items: MenuItem[] }[] = [
  {
    title: "فروشگاه",
    items: [
      { name: "Brands", label: "برندها", icon: "pricetag", tone: "primary" },
      { name: "Warehouses", label: "انبارها", icon: "archive", tone: "info" },
      { name: "Categories", label: "دسته‌بندی‌ها", icon: "grid", tone: "secondary" },
      { name: "FeaturedProducts", label: "محصولات ویژه", icon: "star", tone: "accent" },
      { name: "Pos", label: "فروش حضوری", icon: "cart", tone: "primary" },
      { name: "Discounts", label: "تخفیف‌ها", icon: "pricetags", tone: "success" },
      { name: "Delivery", label: "روش‌های ارسال", icon: "car", tone: "info" },
      { name: "Payments", label: "حساب‌های پرداخت", icon: "card", tone: "primary" },
    ],
  },
  {
    title: "محتوا و ارتباط",
    items: [
      { name: "Articles", label: "مقالات", icon: "document-text", tone: "info" },
      { name: "Notifications", label: "اعلان‌ها", icon: "notifications", tone: "accent" },
      { name: "Referral", label: "معرفی دوستان", icon: "people", tone: "secondary" },
    ],
  },
  {
    title: "سیستم",
    items: [
      { name: "Permissions", label: "دسترسی‌ها", icon: "shield-checkmark", tone: "primary" },
      { name: "Stores", label: "مغازه‌ها", icon: "storefront", tone: "info" },
      { name: "AuditLogs", label: "لاگ‌های حسابرسی", icon: "list", tone: "muted" },
    ],
  },
];

export function MoreScreen() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  return (
    <View style={styles.screen}>
      <AdminHeader title="بیشتر" subtitle="سایر بخش‌های پنل" icon="apps" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {GROUPS.map((group) => (
          <View key={group.title}>
            <View style={styles.sectionHead}>
              <Text display style={styles.sectionTitle}>
                {group.title}
              </Text>
              <LinearGradient
                colors={["rgba(255,45,111,0)", "rgba(255,45,111,0.4)"]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.sectionRule}
              />
            </View>

            <View style={styles.card}>
              {group.items.map((item, index) => (
                <Pressable
                  key={item.name}
                  onPress={() => navigation.navigate(item.name)}
                  style={({ pressed }) => [
                    styles.row,
                    index < group.items.length - 1 && styles.rowBorder,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <IconBadge
                    icon={item.icon}
                    tone={item.tone}
                    size={18}
                    containerSize={38}
                  />
                  <Text style={styles.label}>{item.label}</Text>
                  <Ionicons name="chevron-back" size={16} color={colors.mutedSoft} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { padding: spacing.lg, paddingBottom: 100 },
    sectionHead: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 10,
      marginTop: spacing.md,
      marginBottom: spacing.sm,
    },
    sectionTitle: { fontSize: 17 },
    sectionRule: {
      flex: 1,
      height: 1,
      marginTop: 3,
      borderRadius: 1,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
      ...shadow.card,
    },
    row: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.md,
    },
    rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
    rowPressed: { backgroundColor: colors.surface2 },
    label: { flex: 1, color: colors.fgSoft, fontSize: 13.5, fontWeight: "700" },
  });
