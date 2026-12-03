import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";

import { createUser, getUser, updateUser } from "../api/client";
import type { User } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const ROLES = [
  { key: "customer", label: "مشتری" },
  { key: "admin", label: "مدیر" },
];

export function UserFormScreen() {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const params = useRoute().params as { id?: string } | undefined;
  const id = params?.id;
  const isEdit = !!id;

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("customer");
  const [active, setActive] = useState(true);

  // getUser not in client; fetch via getUsers? We'll add simple by calling getUsers? 
  // Actually client has no getUser. Use admin users list? We'll implement fetch by getUsers pages? 
  // Instead, add getUser to client? We'll call getUsers and find. But simpler: add getUser endpoint.
  useEffect(() => {
    if (!isEdit || !id) return;
    (async () => {
      try {
        const found: any = await getUser(id);
        if (found) {
          setFirstName(found.firstName ?? "");
          setLastName(found.lastName ?? "");
          setPhone(found.phone ?? "");
          setRole(found.role ?? "customer");
          setActive(found.isActive ?? true);
        }
      } catch (e) {
        notifyError(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  const save = async () => {
    if (!phone.trim()) {
      toast.error("شماره موبایل را وارد کنید");
      return;
    }
    setSaving(true);
    try {
      const data: any = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        role,
        isActive: active,
      };
      if (password.trim()) data.password = password.trim();
      if (isEdit && id) await updateUser(id, data);
      else await createUser(data);
      toast.success(isEdit ? "کاربر به‌روزرسانی شد" : "کاربر ساخته شد");
      navigation.goBack();
    } catch (e) {
      notifyError(e);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <AdminHeader title={isEdit ? "ویرایش کاربر" : "کاربر جدید"} subtitle="در حال بارگذاری" icon="people" showBack />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AdminHeader title={isEdit ? "ویرایش کاربر" : "کاربر جدید"} subtitle="اطلاعات کاربر" icon="people" showBack />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.field}>
            <Text style={styles.label}>نام</Text>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="نام" value={firstName} onChangeText={setFirstName} />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>نام خانوادگی</Text>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="نام خانوادگی" value={lastName} onChangeText={setLastName} />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>شماره موبایل</Text>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="09..." value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>رمز عبور {isEdit ? "(خالی = بدون تغییر)" : ""}</Text>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="رمز عبور" value={password} onChangeText={setPassword} secureTextEntry />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>نقش</Text>
            <View style={styles.chipsRow}>
              {ROLES.map((r) => {
                const activeRole = role === r.key;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => setRole(r.key)}
                    style={[styles.catChip, activeRole && styles.catChipActive]}
                  >
                    <Text style={[styles.catChipText, activeRole && styles.catChipTextActive]}>{r.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Pressable style={styles.toggleRow} onPress={() => setActive((v) => !v)}>
            <View style={styles.toggleTextWrap}>
              <Text style={styles.label}>وضعیت حساب</Text>
              <Text style={styles.toggleSub}>{active ? "این کاربر فعال است" : "این کاربر غیرفعال است"}</Text>
            </View>
            <View style={[styles.switch, active && styles.switchOn]}>
              <View style={[styles.switchKnob, active && { transform: [{ translateX: 20 }] }]} />
            </View>
          </Pressable>

          <PrimaryButton label={isEdit ? "ذخیره تغییرات" : "افزودن کاربر"} onPress={save} loading={saving} disabled={saving} style={{ marginTop: spacing.md }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    content: { padding: spacing.lg, paddingBottom: 120 },
    pressed: { opacity: 0.85, transform: [{ scale: 0.995 }] },

    field: { marginBottom: spacing.md },
    label: { color: colors.fgSoft, fontSize: 12, fontWeight: "700", marginBottom: 6 },
    inputWrap: { backgroundColor: colors.surface2, borderRadius: radius.xl, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border },
    input: { paddingVertical: 13, fontSize: 13.5, color: colors.fg },

    chipsRow: { flexDirection: "row", gap: spacing.sm },
    catChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
    catChipActive: { backgroundColor: colors.primarySoft, borderColor: "rgba(255,45,111,0.4)" },
    catChipText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
    catChipTextActive: { color: colors.primary },

    toggleRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.md },
    toggleTextWrap: { flex: 1 },
    toggleSub: { color: colors.muted, fontSize: 11.5, marginTop: 2 },
    switch: { width: 44, height: 26, borderRadius: 13, backgroundColor: colors.surface2, justifyContent: "center", paddingHorizontal: 3 },
    switchOn: { backgroundColor: colors.primary },
    switchKnob: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff" },

    primaryWrap: { borderRadius: radius.xl, overflow: "hidden", ...shadow.tint, marginTop: spacing.md },
    primaryBtn: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 14, paddingHorizontal: spacing.lg },
    primaryText: { color: "#0b0b12", fontSize: 13.5, fontWeight: "900" },
  });
