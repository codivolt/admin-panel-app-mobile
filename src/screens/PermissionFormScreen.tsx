import { Ionicons } from "@expo/vector-icons";
import { useNavigation, usePreventRemove } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { createPermission } from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { Input } from "../components/Input";
import { PrimaryButton } from "../components/PrimaryButton";
import { notifyError, toast } from "../components/Toast";
import { Text } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const GROUP_LABELS: Record<string, string> = {
  products: "محصولات",
  categories: "دسته‌بندی‌ها",
  brands: "برندها",
  orders: "سفارش‌ها",
  users: "کاربران",
  notifications: "اعلان‌ها",
  settings: "تنظیمات",
  permissions: "دسترسی‌ها",
};

const COMMON_ACTIONS = [
  { value: "create", label: "ایجاد (create)" },
  { value: "read", label: "مشاهده (read)" },
  { value: "update", label: "ویرایش (update)" },
  { value: "delete", label: "حذف (delete)" },
  { value: "list", label: "فهرست (list)" },
  { value: "cancel", label: "لغو (cancel)" },
  { value: "approve", label: "تایید (approve)" },
  { value: "reject", label: "رد (reject)" },
  { value: "export", label: "خروجی (export)" },
  { value: "import", label: "ورودی (import)" },
  { value: "manage", label: "مدیریت (manage)" },
];

export function PermissionFormScreen() {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [group, setGroup] = useState("");
  const [action, setAction] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const dirty = !!(group || action || name || description);
  const [leaving, setLeaving] = useState(false);

  const confirmExit = () => {
    Alert.alert("خروج از فرم", "تغییرات ذخیره‌نشده حذف می‌شود، خارج شوید؟", [
      { text: "ادامه ویرایش", style: "cancel" },
      { text: "خروج", style: "destructive", onPress: () => setLeaving(true) },
    ]);
  };

  usePreventRemove(dirty && !leaving, confirmExit);

  useEffect(() => {
    if (leaving) navigation.pop();
  }, [leaving, navigation]);

  const submit = async () => {
    const g = group.trim();
    const a = action.trim();
    if (!g || !a || !name.trim()) {
      toast.error("گروه، اقدام و نام ویژگی الزامی است");
      return;
    }
    const key = `${g}.${a}`;
    if (!/^[a-z0-9_]+(\.[a-z0-9_]+)*$/i.test(key)) {
      toast.error("کلید باید به شکل group.action باشد");
      return;
    }
    setSaving(true);
    try {
      await createPermission({ key, name: name.trim(), description: description.trim() || undefined });
      toast.success("ویژگی مجاز ایجاد شد");
      setLeaving(true);
    } catch (error) {
      notifyError(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AdminHeader title="ویژگی مجاز جدید" subtitle="تعریف ویژگی مجاز جدید" icon="key" showBack />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} pointerEvents={saving ? "none" : "auto"}>
          <Text style={styles.fieldLabel}>گروه ویژگی *</Text>
          <View style={styles.chipWrap}>
            {Object.entries(GROUP_LABELS).map(([value, label]) => (
              <Pressable
                key={value}
                style={[styles.selectChip, group === value && styles.selectChipActive]}
                onPress={() => setGroup(value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: group === value }}
              >
                <Text style={[styles.selectChipText, group === value && styles.selectChipTextActive]}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.fieldLabel}>اقدام (Action) *</Text>
          <View style={styles.chipWrap}>
            {COMMON_ACTIONS.map((act) => (
              <Pressable
                key={act.value}
                style={[styles.selectChip, action === act.value && styles.selectChipActive]}
                onPress={() => setAction(act.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: action === act.value }}
              >
                <Text style={[styles.selectChipText, action === act.value && styles.selectChipTextActive]}>
                  {act.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Input label="نام نمایشی *" placeholder="ایجاد محصول" value={name} onChangeText={setName} />
          <Input label="توضیحات" placeholder="اختیاری" value={description} onChangeText={setDescription} />

          <PrimaryButton
            label="ایجاد ویژگی"
            onPress={submit}
            loading={saving}
            disabled={saving}
            style={{ marginTop: spacing.md }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { padding: spacing.lg, paddingBottom: 120, gap: spacing.sm },
    fieldLabel: { color: colors.muted, fontSize: 12, fontWeight: "700", textAlign: "right", marginTop: spacing.sm, marginBottom: 6 },
    chipWrap: { flexDirection: "row-reverse", flexWrap: "wrap", gap: spacing.xs, marginBottom: spacing.sm },
    selectChip: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 6,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
    },
    selectChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    selectChipText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
    selectChipTextActive: { color: "#0b0b12" },
  });
