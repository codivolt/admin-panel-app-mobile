import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from "react-native";

import {
  createPermission,
  deletePermission,
  getPermissions,
  getRolePermissions,
  updateRolePermissions,
} from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { Badge } from "../components/Badge";
import { BottomSheetModal } from "../components/BottomSheetModal";
import { Input } from "../components/Input";
import { PrimaryButton } from "../components/PrimaryButton";
import { Text } from "../components/Typography";
import { useAuth } from "../context/AuthContext";
import type { RootStackParamList } from "../navigation/types";
import { useTheme } from "../context/ThemeContext";
import { notifyError, toast } from "../components/Toast";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

type RoleKey = "customer" | "courier" | "admin" | "super_admin";

const ROLES: { value: RoleKey; label: string; description: string }[] = [
  { value: "customer", label: "مشتری", description: "کاربران عادی فروشگاه" },
  { value: "courier", label: "پیک", description: "پیک‌های ارسال سفارش" },
  { value: "admin", label: "مدیر", description: "مدیران پنل" },
  { value: "super_admin", label: "مدیر ارشد", description: "دسترسی کامل به سیستم" },
];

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

const groupLabel = (key: string) => {
  const prefix = key.split(".")[0];
  return GROUP_LABELS[prefix] ?? prefix;
};

interface Permission {
  id: string;
  key: string;
  name: string;
  description?: string | null;
}

export function PermissionsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const canEdit = user?.role === "super_admin";

  const [role, setRole] = useState<RoleKey>("admin");
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePerms, setRolePerms] = useState<Record<string, string[]>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ group: "", action: "", name: "", description: "" });
  const [deleteTarget, setDeleteTarget] = useState<Permission | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const pRes = await getPermissions();
      const rRes = await getRolePermissions();
      const permList: Permission[] = Array.isArray(pRes)
        ? pRes
        : (pRes?.data ?? pRes?.permissions ?? []);
      const roleList = Array.isArray(rRes) ? rRes : (rRes?.data ?? rRes?.roles ?? []);
      const roleMap: Record<string, string[]> = {};
      if (Array.isArray(roleList)) {
        for (const r of roleList) {
          roleMap[r.role] = r.permissionKeys ?? r.permissions ?? [];
        }
      } else if (roleList && typeof roleList === "object") {
        Object.assign(roleMap, roleList);
      }
      setPermissions(permList);
      setRolePerms(roleMap);
      setSelected(roleMap[role] ?? []);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    setSelected(rolePerms[role] ?? []);
  }, [role, rolePerms]);

  const assigned = rolePerms[role] ?? [];
  const isDirty = useMemo(() => {
    return [...selected].sort().join("|") !== [...assigned].sort().join("|");
  }, [selected, assigned]);

  const grouped = useMemo(() => {
    const map = new Map<string, Permission[]>();
    for (const permission of permissions) {
      if (!permission.key) continue;
      const group = permission.key.split(".")[0];
      const list = map.get(group) ?? [];
      list.push(permission);
      map.set(group, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [permissions]);

  const toggle = (key: string) => {
    if (!canEdit) return;
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  };

  const save = async () => {
    if (!canEdit) return;
    setSaving(true);
    try {
      await updateRolePermissions(role, selected);
      setRolePerms((prev) => ({ ...prev, [role]: [...selected] }));
      toast.success("دسترسی‌های نقش ذخیره شد");
    } catch (error) {
      notifyError(error);
    } finally {
      setSaving(false);
    }
  };

  const submitCreate = async () => {
    const group = form.group.trim();
    const action = form.action.trim();
    if (!group || !action || !form.name.trim()) {
      toast.error("گروه، اقدام و نام ویژگی الزامی است");
      return;
    }
    const key = `${group}.${action}`;
    if (!/^[a-z0-9_]+(\.[a-z0-9_]+)*$/i.test(key)) {
      toast.error("کلید باید به شکل group.action باشد");
      return;
    }
    try {
      await createPermission({ key, name: form.name.trim(), description: form.description.trim() || undefined });
      toast.success("ویژگی مجاز ایجاد شد");
      setAddOpen(false);
      setForm({ group: "", action: "", name: "", description: "" });
      await load();
    } catch (error) {
      notifyError(error);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deletePermission(deleteTarget.id);
      toast.success("ویژگی مجاز حذف شد");
      setDeleteTarget(null);
      await load();
    } catch (error) {
      notifyError(error);
    }
  };

  const header = (
    <AdminHeader title="دسترسی‌ها" subtitle="ویژگی‌های مجاز سیستم و دسترسی نقش‌ها" icon="shield-checkmark" />
  );

  if (loading) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </View>
    );
  }

  if (failed) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={28} color={colors.danger} />
          <Text style={styles.emptyText}>خطا در بارگذاری دسترسی‌ها</Text>
          <PrimaryButton label="تلاش دوباره" onPress={load} style={{ marginTop: spacing.md }} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {header}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!canEdit ? (
          <View style={styles.warningBox}>
            <Ionicons name="warning-outline" size={20} color={colors.warning} />
            <Text style={styles.warningText}>
              فقط مدیر ارشد می‌تواند دسترسی‌ها را تغییر دهد. شما در حالت مشاهده هستید.
            </Text>
          </View>
        ) : null}

        <Pressable style={styles.helpHeader} onPress={() => setHelpOpen((p) => !p)}>
          <View style={styles.helpLeft}>
            <Ionicons name="help-circle-outline" size={16} color={colors.primary} />
            <Text style={styles.helpTitle}>راهنما</Text>
          </View>
          <Ionicons name={helpOpen ? "chevron-up" : "chevron-down"} size={16} color={colors.muted} />
        </Pressable>
        {helpOpen ? (
          <View style={styles.helpBody}>
            <Text style={styles.helpText}>۱. یک نقش را انتخاب کنید: مشتری، پیک، مدیر یا مدیر ارشد.</Text>
            <Text style={styles.helpText}>۲. ویژگی‌های مجاز هر گروه را مشاهده کنید.</Text>
            <Text style={styles.helpText}>۳. با کلیک روی هر ویژگی، دسترسی آن را برای نقش انتخاب یا لغو کنید.</Text>
            <Text style={styles.helpText}>۴. دکمه «ذخیره دسترسی‌ها» را بزنید.</Text>
            <Text style={styles.helpText}>۵. برای افزودن ویژگی جدید، دکمه «ویژگی جدید» را بزنید.</Text>
          </View>
        ) : null}

        <View style={styles.roleCard}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.roleRow}>
            {ROLES.map((item) => {
              const active = item.value === role;
              return (
                <Pressable
                  key={item.value}
                  onPress={() => setRole(item.value)}
                  style={[styles.roleChip, active && styles.roleChipActive]}
                >
                  <Text style={[styles.roleText, active && styles.roleTextActive]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Text style={styles.roleDesc}>{ROLES.find((r) => r.value === role)?.description}</Text>
          <View style={styles.saveRow}>
            <Text style={styles.countText}>
              {selected.length} از {permissions.length} ویژگی
            </Text>
            <PrimaryButton
              label="ذخیره دسترسی‌ها"
              onPress={save}
              loading={saving}
              disabled={!canEdit || !isDirty || loading}
              style={{ flex: 1 }}
            />
          </View>
        </View>

        {canEdit ? (
          <View style={styles.addWrap}>
            <PrimaryButton label="ویژگی جدید" icon="add" onPress={() => navigation.navigate("PermissionCreate")} />
          </View>
        ) : null}

        {permissions.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="shield-checkmark-outline" size={28} color={colors.primary} />
            <Text style={styles.emptyText}>هیچ ویژگی مجازی تعریف نشده</Text>
            {canEdit ? (
              <PrimaryButton label="افزودن ویژگی" onPress={() => navigation.navigate("PermissionCreate")} style={{ marginTop: spacing.md }} />
            ) : null}
          </View>
        ) : (
          <View style={{ gap: spacing.md }}>
            {grouped.map(([group, items]) => (
              <View key={group} style={styles.groupCard}>
                <Text style={styles.groupTitle}>{groupLabel(group)}</Text>
                <View style={styles.permGrid}>
                  {items.map((permission) => {
                    const checked = selected.includes(permission.key);
                    return (
                      <Pressable
                        key={permission.id}
                        style={[styles.permItem, checked && styles.permItemChecked]}
                        onPress={() => toggle(permission.key)}
                        disabled={!canEdit}
                      >
                        <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                          {checked ? <Ionicons name="checkmark" size={14} color={colors.primary} /> : null}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.permName} numberOfLines={1}>
                            {permission.name}
                          </Text>
                          <Text style={styles.permKey} numberOfLines={1}>
                            {permission.key}
                          </Text>
                          {permission.description ? (
                            <Text style={styles.permDesc} numberOfLines={2}>
                              {permission.description}
                            </Text>
                          ) : null}
                        </View>
                        {canEdit ? (
                          <Pressable
                            onPress={() => setDeleteTarget(permission)}
                            style={styles.deleteBtn}
                            hitSlop={8}
                          >
                            <Ionicons name="trash-outline" size={16} color={colors.danger} />
                          </Pressable>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <BottomSheetModal
        visible={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="حذف ویژگی مجاز"
        icon="trash"
      >
        <View style={styles.deleteBox}>
          <Ionicons name="warning-outline" size={28} color={colors.danger} />
          <Text style={styles.deleteText}>
            ویژگی «{deleteTarget?.name}» و دسترسی نقش‌های مرتبط با آن حذف می‌شود. این عمل قابل بازگشت نیست.
          </Text>
        </View>
        <View style={styles.deleteActions}>
          <Pressable style={styles.cancelBtn} onPress={() => setDeleteTarget(null)}>
            <Text style={styles.cancelText}>انصراف</Text>
          </Pressable>
          <PrimaryButton label="حذف ویژگی" onPress={confirmDelete} style={{ flex: 1 }} />
        </View>
      </BottomSheetModal>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.sm },
    content: { padding: spacing.lg, paddingBottom: 100, gap: spacing.md },
    emptyText: { color: colors.muted, fontSize: 13, fontWeight: "600", marginTop: spacing.sm },
    warningBox: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      padding: spacing.md,
      borderRadius: radius.lg,
      backgroundColor: colors.warningBg ?? colors.surface2,
      borderWidth: 1,
      borderColor: colors.warning,
    },
    warningText: { flex: 1, color: colors.warning, fontSize: 12, fontWeight: "600", textAlign: "right" },
    helpHeader: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      padding: spacing.md,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    helpLeft: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.sm },
    helpTitle: { color: colors.fg, fontSize: 13, fontWeight: "800" },
    helpBody: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 4,
    },
    helpText: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "right" },
    roleCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      gap: spacing.sm,
      ...shadow.card,
    },
    roleRow: { flexDirection: "row", gap: spacing.sm, paddingVertical: spacing.xs },
    roleChip: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    roleChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    roleText: { color: colors.fg, fontSize: 12, fontWeight: "700" },
    roleTextActive: { color: "#0b0b12" },
    roleDesc: { color: colors.muted, fontSize: 12, textAlign: "right" },
    saveRow: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.sm, marginTop: spacing.sm },
    countText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
    addWrap: { marginTop: spacing.xs },
    emptyBox: {
      alignItems: "center",
      justifyContent: "center",
      padding: spacing.xl,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.border,
      backgroundColor: colors.surface,
      gap: spacing.sm,
    },
    groupCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      gap: spacing.sm,
      ...shadow.card,
    },
    groupTitle: { color: colors.fg, fontSize: 14, fontWeight: "900", textAlign: "right" },
    permGrid: { gap: spacing.sm },
    permItem: {
      flexDirection: "row-reverse",
      alignItems: "flex-start",
      gap: spacing.sm,
      padding: spacing.md,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
    },
    permItemChecked: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 2,
    },
    checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
    permName: { color: colors.fg, fontSize: 13, fontWeight: "700", textAlign: "right" },
    permKey: { color: colors.muted, fontSize: 10.5, textAlign: "right", marginTop: 2 },
    permDesc: { color: colors.mutedSoft, fontSize: 10.5, textAlign: "right", marginTop: 2 },
    deleteBtn: {
      width: 30,
      height: 30,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.dangerBg,
    },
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
    deleteBox: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.md },
    deleteText: { color: colors.fg, fontSize: 13, textAlign: "center", lineHeight: 20 },
    deleteActions: { flexDirection: "row-reverse", gap: spacing.sm, marginTop: spacing.md },
    cancelBtn: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 13,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    cancelText: { color: colors.muted, fontSize: 12.5, fontWeight: "800" },
  });
