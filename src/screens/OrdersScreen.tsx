import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";

import {
  getAdminOrders,
  getDashboardStats,
  updateOrderStatus,
} from "../api/client";
import type { Order } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { EmptyState } from "../components/EmptyState";
import { ListPager } from "../components/ListPager";
import { ListSkeleton } from "../components/ListSkeleton";
import { SearchField } from "../components/SearchField";
import { ListActionButton } from "../components/ListActionButton";
import { Badge } from "../components/Badge";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { formatPrice, toFaDigits } from "../utils/format";
import {
  NEXT_ORDER_STATUS,
  ORDER_STATUS_BADGE,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_BADGE,
  PAYMENT_STATUS_LABELS,
  compactPrice,
  formatOrderDate,
  orderAmount,
  orderCustomerName,
  orderCustomerPhone,
  orderItemsCount,
  shortOrderId,
} from "../utils/orders";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PAGE_SIZE = 10;

const STATUS_FILTERS = [
  { key: "", label: "همه" },
  { key: "pending", label: "در انتظار" },
  { key: "processing", label: "در حال پردازش" },
  { key: "shipped", label: "ارسال شده" },
  { key: "delivered", label: "تحویل شده" },
  { key: "cancelled", label: "لغو شده" },
];

const PAYMENT_FILTERS = [
  { key: "", label: "همه" },
  { key: "paid", label: "پرداخت شده" },
  { key: "unpaid", label: "پرداخت نشده" },
  { key: "refunded", label: "بازگشت وجه" },
];

export function OrdersScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const navigation = useNavigation<Nav>();
  const listRef = useRef<FlatList<Order>>(null);
  const focusedOnce = useRef(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [payment, setPayment] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const hasLoadedOnce = useRef(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [summary, setSummary] = useState<{
    totalOrders: number;
    paidOrders: number;
    pendingOrders: number;
    totalRevenue: number;
  } | null>(null);

  const load = async (mode: "initial" | "refresh" | "quiet" = "initial") => {
    setFailed(false);
    if (mode === "refresh") setRefreshing(true);
    else if (mode === "initial") setLoading(true);
    try {
      const res = await getAdminOrders({
        page,
        limit: PAGE_SIZE,
        status,
        paymentStatus: payment,
        search: query,
      });
      setOrders(res.data);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.totalPages));
      hasLoadedOnce.current = true;
    } catch {
      // the API layer already shows the error as a toast
      if (mode === "initial" && !hasLoadedOnce.current) setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadSummary = async () => {
    const [dashboard, all, paid, pending] = await Promise.allSettled([
      getDashboardStats(),
      getAdminOrders({ page: 1, limit: 1 }),
      getAdminOrders({ page: 1, limit: 1, paymentStatus: "paid" }),
      getAdminOrders({ page: 1, limit: 1, status: "pending" }),
    ]);
    const stats: any =
      dashboard.status === "fulfilled"
        ? (dashboard.value as any)?.summary ?? dashboard.value
        : null;
    const totalOf = (result: typeof all) =>
      result.status === "fulfilled" ? result.value.total : 0;
    setSummary({
      totalOrders: totalOf(all),
      paidOrders: totalOf(paid),
      pendingOrders: totalOf(pending),
      totalRevenue: stats?.totalRevenue ?? 0,
    });
  };

  useEffect(() => {
    load("initial");
  }, [page, status, payment, query]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 450);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    void loadSummary();
  }, []);

  useEffect(
    () =>
      navigation.addListener("focus", () => {
        if (!focusedOnce.current) {
          focusedOnce.current = true;
          return;
        }
        load("quiet");
        void loadSummary();
      }),
    [navigation, page, status, payment, query],
  );

  const advance = async (order: Order) => {
    const next = NEXT_ORDER_STATUS[order.status];
    if (!next) return;
    setBusyId(order.id);
    try {
      const updated = await updateOrderStatus(order.id, next);
      setOrders((current) =>
        current.map((item) =>
          item.id === order.id ? { ...item, ...updated } : item,
        ),
      );
      toast.success(
        `سفارش ${shortOrderId(order)} به «${ORDER_STATUS_LABELS[next]}» رفت`,
      );
    } catch (error) {
      notifyError(error);
    } finally {
      setBusyId(null);
    }
  };

  const goToPage = (next: number) => {
    const target = Math.min(Math.max(1, next), totalPages);
    if (target === page) return;
    setPage(target);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const clearFilters = () => {
    setStatus("");
    setPayment("");
    setSearch("");
    setQuery("");
    setPage(1);
  };

  const hasFilters = !!status || !!payment || !!search;
  const receiptPendingCount = orders.filter(
    (order) =>
      !!order.receiptImageUrl && (order.paymentStatus ?? "unpaid") !== "paid",
  ).length;
  const heroStats = [
    {
      label: "پرداخت‌شده",
      value: toFaDigits(summary?.paidOrders ?? 0),
      color: colors.success,
    },
    {
      label: "در انتظار پردازش",
      value: toFaDigits(summary?.pendingOrders ?? 0),
      color: colors.warning,
    },
    {
      label: "فیش در انتظار",
      value: toFaDigits(receiptPendingCount),
      color: colors.accent,
    },
    {
      label: "درآمد ۳۰ روز",
      value: compactPrice(summary?.totalRevenue ?? 0),
      color: colors.secondary,
    },
  ];

  const header = (
    <View>
      <View style={styles.hero}>
        <LinearGradient
          colors={[colors.heroFrom, colors.heroMid, colors.heroTo]}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.heroGlowPrimary} />
        <View style={styles.heroGlowSecondary} />

        <View style={styles.heroTop}>
          <View style={styles.heroIcon}>
            <Ionicons name="receipt" size={22} color={colors.primary} />
          </View>
          <View style={styles.heroTopText}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>پیگیری فروش</Text>
            </View>
            <Text style={styles.heroHint}>
              سفارش‌ها را بررسی و وضعیت پردازش و پرداخت را به‌روز کنید
            </Text>
          </View>
        </View>

        <View style={styles.heroNumberRow}>
          <Text style={styles.heroNumber}>
            {toFaDigits(summary?.totalOrders ?? total)}
          </Text>
          <Text style={styles.heroUnit}>سفارش ثبت‌شده</Text>
        </View>

        <View style={styles.heroStats}>
          {heroStats.map((item) => (
            <View key={item.label} style={styles.heroStat}>
              <View style={[styles.heroStatDot, { backgroundColor: item.color }]} />
              <Text style={styles.heroStatValue} numberOfLines={1}>
                {item.value}
              </Text>
              <Text style={styles.heroStatLabel}>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder="کد سفارش، نام یا شماره موبایل مشتری…"
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {STATUS_FILTERS.map((item) => {
          const active = status === item.key;
          return (
            <Pressable
              key={item.key || "all"}
              onPress={() => {
                setStatus(item.key);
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
        <View style={styles.filterDivider} />
        <Text style={styles.paymentLabel}>پرداخت:</Text>
        {PAYMENT_FILTERS.map((item) => {
          const active = payment === item.key;
          return (
            <Pressable
              key={item.key || "all-payment"}
              onPress={() => {
                setPayment(item.key);
                setPage(1);
              }}
              style={[styles.paymentChip, active && styles.paymentChipActive]}
            >
              <Text
                style={[
                  styles.paymentChipText,
                  active && styles.paymentChipTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.listHead}>
        <Text style={styles.listTitle}>سفارش‌ها</Text>
        <Text style={styles.listCount}>
          {total
            ? `${toFaDigits((page - 1) * PAGE_SIZE + 1)}–${toFaDigits(
                Math.min(page * PAGE_SIZE, total),
              )} از ${toFaDigits(total)}`
            : "۰ مورد"}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <AdminHeader
        title="سفارش‌ها"
        subtitle="مدیریت سفارش‌های فروشگاه"
        icon="receipt"
      />

      {loading && orders.length === 0 ? (
        <ListSkeleton count={3} lines={["45%", "70%", "30%"]} />
      ) : !loading && failed ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="لیست بارگذاری نشد"
          text="اتصال به سرور برقرار نبود. دوباره تلاش کنید."
          actionLabel="تلاش دوباره"
          onAction={() => load("initial")}
        />
      ) : (
        <FlatList
          ref={listRef}
          data={orders}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={header}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load("refresh")}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListFooterComponent={
            <ListPager
              variant="rich"
              page={page}
              pageCount={totalPages}
              onChange={goToPage}
              infoText={`${toFaDigits(total)} سفارش`}
            />
          }
          renderItem={({ item }) => {
            const phone = orderCustomerPhone(item);
            const next = NEXT_ORDER_STATUS[item.status];
            const busy = busyId === item.id;
            const paymentStatus = item.paymentStatus ?? "unpaid";

            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.codeBlock}>
                    <Text style={styles.code}>#{shortOrderId(item)}</Text>
                    <Text style={styles.date}>{formatOrderDate(item.createdAt)}</Text>
                  </View>
                  <View style={styles.badges}>
                    <Badge
                      label={ORDER_STATUS_LABELS[item.status] ?? item.status}
                      color={ORDER_STATUS_BADGE[item.status] ?? "muted"}
                    />
                    <Badge
                      label={PAYMENT_STATUS_LABELS[paymentStatus] ?? paymentStatus}
                      color={PAYMENT_STATUS_BADGE[paymentStatus] ?? "muted"}
                    />
                    {paymentStatus !== "paid" && item.receiptImageUrl ? (
                      <Badge label="فیش در انتظار" color="warning" />
                    ) : null}
                    {item.channel === "pos" ? (
                      <Badge label="حضوری" color="info" />
                    ) : null}
                  </View>
                </View>

                <View style={styles.customerRow}>
                  <Ionicons name="person-outline" size={13} color={colors.muted} />
                  <Text style={styles.customer} numberOfLines={1}>
                    {orderCustomerName(item)}
                  </Text>
                  {phone ? <Text style={styles.phone}>{toFaDigits(phone)}</Text> : null}
                </View>

                <View style={styles.metaRow}>
                  <View style={styles.metaChip}>
                    <Ionicons name="cube-outline" size={11} color={colors.secondary} />
                    <Text style={styles.metaText}>
                      {toFaDigits(orderItemsCount(item))} قلم
                    </Text>
                  </View>
                  <View style={styles.metaChip}>
                    <Ionicons name="cash-outline" size={11} color={colors.success} />
                    <Text style={styles.metaText}>
                      {formatPrice(orderAmount(item))} تومان
                    </Text>
                  </View>
                  {item.store?.name ? (
                    <View style={styles.metaChip}>
                      <Ionicons name="storefront-outline" size={11} color={colors.primary} />
                      <Text style={styles.metaText} numberOfLines={1}>
                        {item.store.name}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.actions}>
                  <ListActionButton icon="eye-outline" label="جزئیات" tone="secondary" onPress={() => navigation.navigate("OrderDetails", { id: item.id })} />
                  {next ? (
                    <ListActionButton icon="arrow-forward" label={ORDER_STATUS_LABELS[next]} tone="primary" onPress={() => advance(item)} loading={busy} disabled={busy} />
                  ) : null}
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="receipt-outline"
              title={
                hasFilters
                  ? "سفارشی با این مشخصات پیدا نشد"
                  : "هنوز سفارشی ثبت نشده است"
              }
              text={
                hasFilters
                  ? "جستجو یا فیلترها را تغییر دهید."
                  : "سفارش‌های ثبت‌شده فروشگاه اینجا نمایش داده می‌شوند."
              }
              actionLabel={hasFilters ? "پاک کردن فیلترها" : undefined}
              onAction={hasFilters ? clearFilters : undefined}
            />
          }
        />
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { paddingBottom: 110 },

    hero: {
      marginHorizontal: spacing.lg,
      marginTop: spacing.md,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
      padding: spacing.lg,
      ...shadow.card,
    },
    heroGlowPrimary: {
      position: "absolute",
      top: -70,
      right: -50,
      width: 190,
      height: 190,
      borderRadius: 95,
      backgroundColor: "rgba(255,45,111,0.16)",
    },
    heroGlowSecondary: {
      position: "absolute",
      bottom: -80,
      left: -60,
      width: 200,
      height: 200,
      borderRadius: 100,
      backgroundColor: "rgba(34,211,238,0.10)",
    },
    heroTop: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
    heroIcon: {
      width: 46,
      height: 46,
      borderRadius: radius.lg,
      alignItems: "center",
      justifyContent: "center",
    },
    heroTopText: { flex: 1 },
    eyebrowRow: { flexDirection: "row-reverse", alignItems: "center", gap: 6 },
    eyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
    eyebrow: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.6,
    },
    heroHint: { color: colors.muted, fontSize: 11.5, marginTop: 3, textAlign: "right" },
    heroNumberRow: {
      flexDirection: "row-reverse",
      alignItems: "flex-end",
      justifyContent: "flex-start",
      gap: 8,
      marginTop: spacing.md,
    },
    heroNumber: {
      fontFamily: "Vazirmatn_900Black",
      color: colors.fg,
      fontSize: 36,
      lineHeight: 44,
    },
    heroUnit: { color: colors.fgSoft, fontSize: 12.5, fontWeight: "700", marginBottom: 7 },
    heroStats: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    heroStat: {
      flexBasis: "48%",
      flexGrow: 1,
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
      paddingVertical: 8,
      paddingHorizontal: 4,
      borderRadius: radius.md,
      backgroundColor: colors.heroChipBg,
      borderWidth: 1,
      borderColor: colors.heroChipBorder,
    },
    heroStatDot: { width: 6, height: 6, borderRadius: 3 },
    heroStatValue: {
      color: colors.fg,
      fontSize: 13,
      fontWeight: "800",
      textAlign: "center",
    },
    heroStatLabel: {
      color: colors.muted,
      fontSize: 9.5,
      fontWeight: "600",
      textAlign: "center",
    },

    statusChips: {
      flexDirection: "row-reverse",
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingVertical: spacing.xs,
    },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    chipActive: { backgroundColor: colors.primarySoft, borderColor: "rgba(255,45,111,0.4)" },
    chipText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
    chipTextActive: { color: colors.primary },

    paymentChips: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingVertical: spacing.xs,
    },
    filterRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: spacing.sm,
    },
    filterDivider: {
      width: 1,
      height: 24,
      backgroundColor: colors.border,
      marginHorizontal: 2,
    },
    paymentLabel: { color: colors.mutedSoft, fontSize: 11, fontWeight: "700" },
    paymentChip: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: radius.full,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    paymentChipActive: { backgroundColor: colors.secondarySoft, borderColor: "rgba(34,211,238,0.35)" },
    paymentChipText: { color: colors.muted, fontSize: 10.5, fontWeight: "700" },
    paymentChipTextActive: { color: colors.secondary },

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
      marginHorizontal: spacing.lg,
      marginBottom: spacing.md,
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      ...shadow.card,
    },
    cardTop: {
      flexDirection: "row-reverse",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: spacing.sm,
      flexWrap: "wrap",
    },
    codeBlock: { alignItems: "flex-end", flexShrink: 1, minWidth: 0 },
    code: {
      color: colors.fg,
      fontSize: 13,
      fontWeight: "900",
      letterSpacing: 0.3,
      textAlign: "right",
    },
    date: { color: colors.muted, fontSize: 10.5, marginTop: 3 },
    badges: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: 6,
      justifyContent: "flex-start",
      flex: 1,
      flexShrink: 1,
      minWidth: 0,
    },

    customerRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 5,
      marginTop: spacing.md,
    },
    customer: { flex: 1, color: colors.fgSoft, fontSize: 12.5, fontWeight: "700", textAlign: "right" },
    phone: { color: colors.muted, fontSize: 11, fontWeight: "600" },

    metaRow: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 6, marginTop: 6 },
    metaChip: {
      flexDirection: "row-reverse",
      maxWidth: 150,
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: radius.md,
      backgroundColor: colors.surface2,
    },
    metaText: { color: colors.fgSoft, fontSize: 10, fontWeight: "700" },

    actions: { flexDirection: "row-reverse", gap: spacing.sm, marginTop: spacing.md },
  });
