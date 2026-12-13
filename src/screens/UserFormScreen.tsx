import { Ionicons } from "@expo/vector-icons";
import { useNavigation, usePreventRemove, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { createUser, getUser, updateUser } from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { ToggleRow } from "../components/ToggleRow";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useAuth } from "../context/AuthContext";
import { useStore } from "../context/StoreContext";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const ALL_ROLES = [
  { key: "customer", label: "مشتری" },
  { key: "courier", label: "پیک" },
  { key: "admin", label: "مدیر" },
  { key: "super_admin", label: "مدیر ارشد" },
] as const;

const PRIVILEGED_ROLES = ["admin", "super_admin"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^(?:\+98|0098|98|0)?9\d{9}$/;

export function UserFormScreen() {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const { user: currentUser } = useAuth();
  const { stores, selectedStore } = useStore();
  const styles = createStyles(colors);
  const params = useRoute().params as { id?: string } | undefined;
  const id = params?.id;
  const isEdit = !!id;
  const isSuperAdmin = currentUser?.role === "super_admin";

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("customer");
  const [loadedRole, setLoadedRole] = useState<string>("customer");
  const [active, setActive] = useState(true);
  const [storeId, setStoreId] = useState<string | undefined>(undefined);

  const initialRef = useRef({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    role: "customer",
    active: true,
    storeId: undefined as string | undefined,
  });
  const [leaving, setLeaving] = useState(false);

  const dirty =
    firstName !== initialRef.current.firstName ||
    lastName !== initialRef.current.lastName ||
    email !== initialRef.current.email ||
    phone !== initialRef.current.phone ||
    role !== initialRef.current.role ||
    active !== initialRef.current.active ||
    storeId !== initialRef.current.storeId;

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

  React.useEffect(() => {
    if (isSuperAdmin && !isEdit && !storeId && selectedStore) {
      setStoreId(selectedStore.id);
      initialRef.current = { ...initialRef.current, storeId: selectedStore.id };
    }
  }, [isSuperAdmin, isEdit, storeId, selectedStore]);

  useEffect(() => {
    if (!isEdit || !id) return;
    (async () => {
      try {
        const found: any = await getUser(id);
        if (found) {
          setFirstName(found.firstName ?? "");
          setLastName(found.lastName ?? "");
          setEmail(found.email ?? "");
          setPhone(found.phone ?? "");
          setRole(found.role ?? "customer");
          setLoadedRole(found.role ?? "customer");
          setActive(found.isActive ?? true);
          setStoreId(found.storeId ?? undefined);
          initialRef.current = {
            firstName: found.firstName ?? "",
            lastName: found.lastName ?? "",
            email: found.email ?? "",
            phone: found.phone ?? "",
            role: found.role ?? "customer",
            active: found.isActive ?? true,
            storeId: found.storeId ?? undefined,
          };
        }
      } catch (e) {
        notifyError(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  const targetIsPrivileged =
    isEdit && PRIVILEGED_ROLES.includes(loadedRole);
  const isSelf = isEdit && id === currentUser?.id;
  const canManageTarget = !isEdit || isSuperAdmin || isSelf || !targetIsPrivileged;

  const roleOptions = useMemo(
    () =>
      ALL_ROLES.filter(
        (item) =>
          isSuperAdmin ||
          (item.key !== "admin" && item.key !== "super_admin"),
      ),
    [isSuperAdmin],
  );

  const save = async () => {
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (!isEdit) {
      if (!trimmedEmail) {
        toast.error("ایمیل را وارد کنید");
        return;
      }
      if (!EMAIL_PATTERN.test(trimmedEmail)) {
        toast.error("ایمیل معتبر نیست");
        return;
      }
      if (password.length < 6) {
        toast.error("رمز عبور باید حداقل ۶ کاراکتر باشد");
        return;
      }
    } else if (password.trim() && password.trim().length < 6) {
      toast.error("رمز عبور باید حداقل ۶ کاراکتر باشد");
      return;
    }

    if (trimmedPhone && !PHONE_PATTERN.test(trimmedPhone)) {
      toast.error("شماره موبایل معتبر نیست");
      return;
    }

    setSaving(true);
    try {
      const data: Record<string, unknown> = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        isActive: active,
      };
      if (trimmedPhone) data.phone = trimmedPhone;
      if (isSuperAdmin || !targetIsPrivileged) data.role = role;
      if (isSuperAdmin && storeId) data.storeId = storeId;
      if (password.trim()) data.password = password.trim();

      if (isEdit && id) {
        await updateUser(id, data);
      } else {
        data.email = trimmedEmail;
        await createUser(data);
      }
      toast.success(isEdit ? "کاربر به‌روزرسانی شد" : "کاربر ساخته شد");
      setLeaving(true);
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

  if (!canManageTarget) {
    return (
      <View style={styles.screen}>
        <AdminHeader title="ویرایش کاربر" subtitle="دسترسی محدود" icon="lock-closed" showBack />
        <View style={styles.center}>
          <View style={styles.blockedCard}>
            <Ionicons name="shield-outline" size={30} color={colors.warning} />
            <Text style={styles.blockedTitle}>دسترسی لازم را ندارید</Text>
            <Text style={styles.blockedText}>
              این حساب دارای نقش مدیریتی است و فقط مدیر ارشد می‌تواند آن را
              ویرایش کند.
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AdminHeader title={isEdit ? "ویرایش کاربر" : "کاربر جدید"} subtitle="اطلاعات کاربر" icon="people" showBack />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} pointerEvents={saving ? "none" : "auto"}>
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
            <Text style={styles.label}>ایمیل {isEdit ? "" : "*"}</Text>
            {isEdit ? (
              <View style={[styles.inputWrap, styles.readonlyWrap]}>
                <Text style={styles.readonlyText}>{email || "—"}</Text>
              </View>
            ) : (
              <View style={styles.inputWrap}>
                <TextInput
                  style={styles.input}
                  placeholder="name@example.com"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>
            )}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>شماره موبایل</Text>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="09..." value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>
              رمز عبور {isEdit ? "(خالی = بدون تغییر)" : "*"}
            </Text>
            <View style={styles.inputWrap}>
              <TextInput
                style={styles.input}
                placeholder={isEdit ? "رمز عبور جدید" : "حداقل ۶ کاراکتر"}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>نقش</Text>
            <View style={styles.chipsRow}>
              {roleOptions.map((r) => {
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
            {targetIsPrivileged && !isSuperAdmin ? (
              <Text style={styles.hint}>
                نقش فعلی این کاربر «
                {ALL_ROLES.find((item) => item.key === loadedRole)?.label ??
                  loadedRole}
                » است و فقط مدیر ارشد می‌تواند آن را تغییر دهد.
              </Text>
            ) : !isSuperAdmin ? (
              <Text style={styles.hint}>
                فقط مدیر ارشد می‌تواند نقش مدیریتی تعیین کند.
              </Text>
            ) : null}
          </View>

                    <View style={styles.field}>
            <Text style={styles.label}>مغازه</Text>
            {isSuperAdmin ? (
              <View style={styles.chipsRow}>
                {stores.map((store) => {
                  const activeStore = storeId === store.id;
                  return (
                    <Pressable
                      key={store.id}
                      onPress={() => setStoreId(store.id)}
                      style={[styles.catChip, activeStore && styles.catChipActive]}
                    >
                      <Text style={[styles.catChipText, activeStore && styles.catChipTextActive]}>
                        {store.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={[styles.inputWrap, styles.readonlyWrap]}>
                <Text style={styles.readonlyText}>
                  {currentUser?.store?.name ?? "مغازه فعلی"}
                </Text>
              </View>
            )}
          </View>

          <ToggleRow
            label="وضعیت حساب"
            hint={active ? "این کاربر فعال است" : "این کاربر غیرفعال است"}
            value={active}
            onChange={setActive}
          />

          <PrimaryButton label={isEdit ? "ذخیره تغییرات" : "افزودن کاربر"} onPress={save} loading={saving} disabled={saving} style={{ marginTop: spacing.md }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg },
    content: { padding: spacing.lg, paddingBottom: 120 },

    field: { marginBottom: spacing.md },
    label: { color: colors.fgSoft, fontSize: 12, fontWeight: "700", marginBottom: 6 },
    inputWrap: { backgroundColor: colors.surface2, borderRadius: radius.xl, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border },
    input: { paddingVertical: 13, fontSize: 13.5, color: colors.fg },
    readonlyWrap: { paddingVertical: 13 },
    readonlyText: { color: colors.muted, fontSize: 13.5 },
    hint: { color: colors.muted, fontSize: 10.5, marginTop: 6 },

    chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
    catChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
    catChipActive: { backgroundColor: colors.primarySoft, borderColor: "rgba(255,45,111,0.4)" },
    catChipText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
    catChipTextActive: { color: colors.primary },

    blockedCard: {
      alignItems: "center",
      gap: spacing.sm,
      padding: spacing.lg,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      ...shadow.card,
    },
    blockedTitle: { color: colors.fg, fontSize: 14, fontWeight: "800" },
    blockedText: { color: colors.muted, fontSize: 12, lineHeight: 19, textAlign: "center" },
  });
