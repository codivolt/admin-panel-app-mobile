import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";

import { getAuditLogs } from "../api/client";
import type { AuditLog } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { EmptyState } from "../components/EmptyState";
import { ListPager } from "../components/ListPager";
import { SearchField } from "../components/SearchField";
import { Text } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { toFaDigits } from "../utils/format";
import { formatOrderDate } from "../utils/orders";

const PAGE_SIZE = 20;

const ACTION_LABELS: Record<string, string> = {
  CREATE: "ایجاد",
  UPDATE: "ویرایش",
  DELETE: "حذف",
  LOGIN: "ورود",
  LOGOUT: "خروج",
  REFRESH_TOKEN: "تمدید نشست",
  UPDATE_STATUS: "تغییر وضعیت",
  UPDATE_PAYMENT: "تغییر پرداخت",
  CANCEL: "لغو سفارش",
  ASSIGN_COURIER: "تخصیص پیک",
  DELIVER: "تحویل سفارش",
  UPLOAD_RECEIPT: "بارگذاری فیش",
  UPLOAD_AVATAR: "بارگذاری آواتار",
  UPLOAD: "بارگذاری فایل",
  VERIFY: "تأیید",
  SEND_CODE: "ارسال کد",
  MARK_READ: "علامت خوانده‌شده",
  MARK_ALL_READ: "خواندن همه اعلان‌ها",
  EXPIRE_RECEIPT_ORDERS: "لغو خودکار سفارش‌ها",
};

const RESOURCE_LABELS: Record<string, string> = {
  orders: "سفارش",
  products: "محصول",
  categories: "دسته‌بندی",
  brands: "برند",
  users: "کاربر",
  articles: "مقاله",
  notifications: "اعلان",
  auth: "احراز هویت",
  discounts: "تخفیف",
  payments: "پرداخت",
  "delivery-methods": "روش ارسال",
  featured: "محصولات ویژه",
  audit: "گزارش",
};

const ROLE_LABELS: Record<string, string> = {
  customer: "مشتری",
  courier: "پیک",
  admin: "مدیر",
  super_admin: "مدیر ارشد",
};

const ACTION_FILTERS = [
  { key: "", label: "همه" },
  { key: "CREATE", label: "ایجاد" },
  { key: "UPDATE", label: "ویرایش" },
  { key: "DELETE", label: "حذف" },
  { key: "UPDATE_STATUS", label: "تغییر وضعیت" },
  { key: "CANCEL", label: "لغو سفارش" },
  { key: "LOGIN", label: "ورود" },
];

const RESOURCE_FILTERS = [
  { key: "", label: "همه" },
  { key: "orders", label: "سفارش‌ها" },
  { key: "products", label: "محصولات" },
  { key: "users", label: "کاربران" },
  { key: "articles", label: "مقالات" },
  { key: "auth", label: "احراز هویت" },
];

function actionLabel(log: AuditLog): string {
  const key = (log.action ?? "").toUpperCase();
  if (key && ACTION_LABELS[key]) return ACTION_LABELS[key];
  if (key) return key;
  if (log.method === "DELETE") return "حذف";
  if (log.method === "POST") return "ایجاد";
  if (log.method === "PUT" || log.method === "PATCH") return "ویرایش";
  return "عملیات";
}

function resourceLabel(log: AuditLog): string {
  const key = (log.resource ?? "").toLowerCase();
  return RESOURCE_LABELS[key] ?? (key || "—");
}

function actionIcon(log: AuditLog): keyof typeof Ionicons.glyphMap {
  const key = (log.action ?? "").toUpperCase();
  if (key.includes("DELETE")) return "trash-outline";
  if (key.includes("CANCEL") || key.includes("EXPIRE")) return "close-circle-outline";
  if (key.includes("LOGIN")) return "log-in-outline";
  if (key.includes("LOGOUT")) return "log-out-outline";
  if (key.includes("PAYMENT") || key.includes("RECEIPT")) return "wallet-outline";
  if (key.includes("UPLOAD")) return "cloud-upload-outline";
  if (key.includes("CREATE")) return "add-circle-outline";
  return "create-outline";
}

function summarizeDetails(details: unknown): string | null {
  if (!details || typeof details !== "object" || Array.isArray(details)) {
    return null;
  }
  const entries = Object.entries(details as Record<string, unknown>)
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .slice(0, 3)
    .map(([key, value]) => {
      const text = Array.isArray(value)
        ? `${value.length} مورد`
        : typeof value === "object"
          ? "—"
          : String(value);
      return `${key}: ${text}`;
    });
  if (!entries.length) return null;
  const text = entries.join(" • ");
  return text.length > 90 ? `${text.slice(0, 90)}…` : text;
}

export function AuditLogsScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [items, setItems] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("");
  const [resource, setResource] = useState("");
  const [failed, setFailed] = useState(false);
  const hasLoadedOnce = useRef(false);

  const load = async (
    targetPage = 1,
    mode: "initial" | "refresh" | "quiet" = "initial",
  ) => {
    setFailed(false);
    if (mode === "refresh") setRefreshing(true);
    else if (mode === "initial") setLoading(true);
    try {
      const res = await getAuditLogs({
        page: targetPage,
        limit: PAGE_SIZE,
        search: query,
        action,
        resource,
      });
      setItems(res.data ?? []);
      setTotal(res.total ?? 0);
      setTotalPages(Math.max(1, res.totalPages ?? 1));
      setPage(targetPage);
      hasLoadedOnce.current = true;
    } catch {
      // API layer shows the error toast
      if (mode === "initial" && !hasLoadedOnce.current) setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 450);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    void load(1, "initial");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, action, resource]);

  const goToPage = (next: number) => {
    const target = Math.min(Math.max(1, next), totalPages);
    if (target === page) return;
    void load(target, "quiet");
  };

  const header = (
    <View>
      <View style={styles.summaryCard}>
        <View style={styles.summaryIcon}>
          <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.summaryTitle}>گزارش فعالیت مدیران</Text>
          <Text style={styles.summaryHint}>
            هر عملیات با نام کاربر، زمان و جزئیات ثبت می‌شود.
          </Text>
        </View>
        <View style={styles.summaryCount}>
          <Text style={styles.summaryCountValue}>{toFaDigits(total)}</Text>
          <Text style={styles.summaryCountLabel}>رکورد</Text>
        </View>
      </View>

      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder="جستجوی نام، شماره، مسیر یا شناسه…"
      />

      <View style={styles.chipRow}>
        {ACTION_FILTERS.map((item) => {
          const active = action === item.key;
          return (
            <Pressable
              key={item.key || "all"}
              onPress={() => {
                setAction(item.key);
                setPage(1);
              }}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.chipRow, styles.chipRowSecondary]}>
        {RESOURCE_FILTERS.map((item) => {
          const active = resource === item.key;
          return (
            <Pressable
              key={item.key || "all-resource"}
              onPress={() => {
                setResource(item.key);
                setPage(1);
              }}
              style={[styles.resourceChip, active && styles.resourceChipActive]}
            >
              <Text
                style={[
                  styles.resourceChipText,
                  active && styles.resourceChipTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.listHead}>
        <Text style={styles.listTitle}>آخرین فعالیت‌ها</Text>
        <Text style={styles.listCount}>
          {total ? `${toFaDigits(total)} مورد` : "۰ مورد"}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <AdminHeader title="لاگ‌های حسابرسی" subtitle="ثبت فعالیت‌ها" icon="list" showBack />

      {loading && items.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : !loading && failed ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="لیست بارگذاری نشد"
          text="اتصال به سرور برقرار نبود. دوباره تلاش کنید."
          actionLabel="تلاش دوباره"
          onAction={() => load(page, "initial")}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={header}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(page, "refresh")}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListFooterComponent={
            <ListPager page={page} pageCount={totalPages} onChange={goToPage} />
          }
          ListEmptyComponent={
            <EmptyState
              icon="list-outline"
              title={
                search || action || resource
                  ? "فعالیتی با این فیلتر پیدا نشد"
                  : "هنوز فعالیتی ثبت نشده"
              }
              text="جستجو یا فیلترها را تغییر دهید."
            />
          }
          renderItem={({ item }) => {
            const success =
              item.statusCode == null ||
              (item.statusCode >= 200 && item.statusCode < 400);
            const userName =
              item.userName?.trim() ||
              (item.userPhone ? toFaDigits(item.userPhone) : "سیستم");
            const role = item.userRole ? ROLE_LABELS[item.userRole] ?? item.userRole : null;
            const details = summarizeDetails(item.details);
            const target = [resourceLabel(item), item.resourceId]
              .filter(Boolean)
              .join(" · ");
            return (
              <View style={styles.card}>
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: success ? colors.primarySoft : colors.dangerBg,
                    },
                  ]}
                >
                  <Ionicons
                    name={actionIcon(item)}
                    size={18}
                    color={success ? colors.primary : colors.danger}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.cardHead}>
                    <Text style={styles.actionLabel} numberOfLines={1}>
                      {actionLabel(item)}
                    </Text>
                    <View style={styles.methodBadge}>
                      <Text style={styles.methodText}>{item.method ?? "—"}</Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: success
                            ? colors.successBg
                            : colors.dangerBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          { color: success ? colors.success : colors.danger },
                        ]}
                      >
                        {success
                          ? "موفق"
                          : `خطا ${toFaDigits(item.statusCode ?? 0)}`}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.target} numberOfLines={1}>
                    {target || "—"}
                    {item.path ? <Text style={styles.path}> · {item.path}</Text> : null}
                  </Text>

                  <View style={styles.userRow}>
                    <Ionicons
                      name={item.userId ? "person-circle-outline" : "hardware-chip-outline"}
                      size={13}
                      color={colors.muted}
                    />
                    <Text style={styles.userName} numberOfLines={1}>
                      {userName}
                    </Text>
                    {item.userPhone && item.userName ? (
                      <Text style={styles.userPhone}>{toFaDigits(item.userPhone)}</Text>
                    ) : null}
                    {role ? (
                      <View style={styles.roleChip}>
                        <Text style={styles.roleText}>{role}</Text>
                      </View>
                    ) : null}
                  </View>

                  {details ? (
                    <Text style={styles.details} numberOfLines={2}>
                      {details}
                    </Text>
                  ) : null}

                  {!success && item.errorMessage ? (
                    <Text style={styles.errorText} numberOfLines={2}>
                      {item.errorMessage}
                    </Text>
                  ) : null}

                  <Text style={styles.time}>
                    {formatOrderDate(item.createdAt)}
                    {item.ip ? ` · ${item.ip}` : ""}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    content: { paddingBottom: 110 },

    summaryCard: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      marginHorizontal: spacing.lg,
      marginTop: spacing.md,
      padding: spacing.md,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      ...shadow.card,
    },
    summaryIcon: {
      width: 42,
      height: 42,
      borderRadius: radius.lg,
      backgroundColor: colors.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    summaryTitle: { color: colors.fg, fontSize: 13.5, fontWeight: "800", textAlign: "right" },
    summaryHint: { color: colors.muted, fontSize: 10.5, marginTop: 3, textAlign: "right" },
    summaryCount: { alignItems: "center" },
    summaryCountValue: { color: colors.primary, fontSize: 16, fontWeight: "900" },
    summaryCountLabel: { color: colors.muted, fontSize: 9.5, fontWeight: "700" },

    chipRow: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
    },
    chipRowSecondary: { paddingTop: spacing.sm },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    chipActive: { backgroundColor: colors.primarySoft, borderColor: "rgba(255,45,111,0.4)" },
    chipText: { color: colors.muted, fontSize: 11.5, fontWeight: "700" },
    chipTextActive: { color: colors.primary },
    resourceChip: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: radius.full,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    resourceChipActive: {
      backgroundColor: colors.secondarySoft,
      borderColor: "rgba(34,211,238,0.35)",
    },
    resourceChipText: { color: colors.muted, fontSize: 10.5, fontWeight: "700" },
    resourceChipTextActive: { color: colors.secondary },

    listHead: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: spacing.lg,
      marginTop: spacing.lg,
      marginBottom: spacing.sm,
    },
    listTitle: { color: colors.fg, fontSize: 15, fontWeight: "800" },
    listCount: { color: colors.muted, fontSize: 11, fontWeight: "700" },

    card: {
      flexDirection: "row-reverse",
      alignItems: "flex-start",
      gap: spacing.sm,
      marginHorizontal: spacing.lg,
      marginBottom: spacing.md,
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      ...shadow.card,
    },
    iconBox: {
      width: 38,
      height: 38,
      borderRadius: radius.lg,
      alignItems: "center",
      justifyContent: "center",
    },
    cardHead: {
      flexDirection: "row-reverse",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 6,
    },
    actionLabel: { color: colors.fg, fontSize: 13, fontWeight: "800", textAlign: "right" },
    methodBadge: {
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: radius.sm,
      backgroundColor: colors.surface2,
    },
    methodText: { color: colors.muted, fontSize: 9, fontWeight: "800" },
    statusBadge: {
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: radius.full,
    },
    statusText: { fontSize: 9.5, fontWeight: "800" },

    target: { color: colors.fgSoft, fontSize: 11.5, fontWeight: "700", marginTop: 5, textAlign: "right" },
    path: { color: colors.mutedSoft, fontSize: 10, fontWeight: "500" },

    userRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 4,
      marginTop: 5,
    },
    userName: { color: colors.muted, fontSize: 10.5, fontWeight: "700" },
    userPhone: { color: colors.mutedSoft, fontSize: 10 },
    roleChip: {
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: radius.sm,
      backgroundColor: colors.surface2,
    },
    roleText: { color: colors.secondary, fontSize: 9, fontWeight: "800" },

    details: {
      color: colors.muted,
      fontSize: 10.5,
      lineHeight: 16,
      marginTop: 5,
      textAlign: "right",
    },
    errorText: {
      color: colors.danger,
      fontSize: 10.5,
      lineHeight: 16,
      marginTop: 4,
      textAlign: "right",
    },
    time: { color: colors.mutedSoft, fontSize: 9.5, marginTop: 6, textAlign: "right" },
  });
