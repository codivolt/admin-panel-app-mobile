import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useNavigation } from "@react-navigation/native";

import { AdminHeader } from "../components/AdminHeader";
import { IconBadge } from "../components/IconBadge";
import { Text } from "../components/Typography";
import { colors, radius, shadow, spacing } from "../theme";

const ITEMS: { name: string; label: string; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [
  { name: "Brands", label: "برندها", icon: "pricetag", color: colors.primary },
  { name: "Categories", label: "دسته‌بندی‌ها", icon: "grid", color: colors.secondary },
  { name: "Articles", label: "مقالات", icon: "document-text", color: colors.violet },
  { name: "Delivery", label: "روش‌های ارسال", icon: "car", color: colors.info },
  { name: "Discounts", label: "تخفیف‌ها", icon: "pricetag", color: colors.accent },
  { name: "Payments", label: "حساب‌های پرداخت", icon: "card", color: colors.success },
  { name: "Notifications", label: "اعلان‌ها", icon: "notifications", color: colors.info },
  { name: "AuditLogs", label: "لاگ‌های حسابرسی", icon: "list", color: colors.muted },
  { name: "FeaturedProducts", label: "محصولات ویژه", icon: "star", color: colors.accent },
  { name: "Referral", label: "معرفی دوستان", icon: "people", color: colors.primary },
  { name: "Permissions", label: "دسترسی‌ها", icon: "shield-checkmark", color: colors.violet },
];

export function MoreScreen() {
  const navigation = useNavigation<any>();

  return (
    <View style={styles.screen}>
      <AdminHeader title="بیشتر" subtitle="سایر بخش‌های پنل" icon="apps" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.grid}>
          {ITEMS.map((it) => (
            <Pressable
              key={it.name}
              style={styles.item}
              onPress={() => navigation.navigate(it.name)}
            >
              <IconBadge icon={it.icon as any} color={it.color} backgroundColor={it.color + "22"} size={22} containerSize={52} />
              <Text style={styles.label}>{it.label}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 100 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  item: {
    width: "47%",
    backgroundColor: colors.surface,
    borderRadius: radius.xxl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: "center",
    gap: spacing.sm,
    ...shadow.card,
  },
  iconWrap: { width: 52, height: 52, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 13, fontWeight: "700", textAlign: "center" },
});