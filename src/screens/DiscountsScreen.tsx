import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";

import {
  deleteDiscount,
  getDiscounts,
  getDiscountStats,
} from "../api/client";
import type { Discount, DiscountStats } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { ListActionButton } from "../components/ListActionButton";
import { Badge } from "../components/Badge";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import {
  DISCOUNT_STATUS_META,
  DISCOUNT_TYPE_LABELS,
  discountTypeText,
  discountUsageText,
} from "../utils/discounts";
import { formatPrice, toFaDigits } from "../utils/format";
import { formatJalaliDate } from "../utils/jalali";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PAGE_SIZE = 10;

const STATUS_FILTERS = [
  { key: "", label: "همه" },
  { key: "active", label: "فعال" },
  { key: "inactive", label: "غیرفعال" },
  { key: "expired", label: "منقضی" },
  { key: "used_up", label: "تمام شده" },
];

export function DiscountsScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const navigation = useNavigation<Nav>();
  const listRef = useRef<FlatList<Discount>>(null);
  const focusedOnce = useRef(false);

  const [items, setItems] = useState<Discount[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<DiscountStats | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Discount | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async (mode: "initial" | "refresh" | "quiet" = "initial") => {
    if (mode === "refresh") setRefreshing(true);
    else if (mode === "initial") setLoading(true);
    try {
      const res = await getDiscounts({
        page,
        limit: PAGE_SIZE,
        status,
        search: query,
      });
      setItems(res.data);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.totalPages));
    } catch {
      // the API layer already shows the error as a toast
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadStats = async () => {
    try {
      setStats(await getDiscountStats());
    } catch {
      // keep the previous numbers
    }
  };

  useEffect(() => {
    load("initial");
  }, [page, status, query]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 450);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    void loadStats();
  }, []);

  useEffect(
    () =>
      navigation.addListener("focus", () => {
        if (!focusedOnce.current) {
          focusedOnce.current = true;
          return;
        }
        load("quiet");
        void loadStats();
      }),
    [navigation, page, status, query],
  );

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDiscount(deleteTarget.id);
      toast.success(`کد «${deleteTarget.code}» حذف شد`);
      setDeleteTarget(null);
      setItems((current) => current.filter((item) => item.id !== deleteTarget.id));
      setTotal((current) => Math.max(0, current - 1));
      void loadStats();
      if (items.length === 1 && page > 1) setPage(page - 1);
    } catch (error) {
      notifyError(error);
    } finally {
      setDeleting(false);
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
    setSearch("");
    setQuery("");
    setPage(1);
  };

  const hasFilters = !!status || !!search;

  const heroStats = [
    { label: "فعال", value: stats?.active ?? 0, color: colors.success },
    { label: "غیرفعال", value: stats?.inactive ?? 0, color: colors.mutedSoft },
    { label: "منقضی", value: stats?.expired ?? 0, color: colors.danger },
    { label: "تمام شده", value: stats?.usedUp ?? 0, color: colors.warning },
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
            <Ionicons name="pricetag" size={22} color={colors.primary} />
          </View>
          <View style={styles.heroTopText}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>کمپین فروش</Text>
            </View>
            <Text style={styles.heroHint}>
              کد تخفیف درصدی یا مبلغ ثابت بسازید و شرایط استفاده را کنترل کنید
            </Text>
          </View>
        </View>

        <View style={styles.heroNumberRow}>
          <Text style={styles.heroNumber}>{toFaDigits(stats?.total ?? total)}</Text>
          <Text style={styles.heroUnit}>کد تخفیف</Text>
        </View>

        <View style={styles.heroStats}>
          {heroStats.map((item) => (
            <View key={item.label} style={styles.heroStat}>
              <View style={[styles.heroStatDot, { backgroundColor: item.color }]} />
              <Text style={styles.heroStatValue}>{toFaDigits(item.value)}</Text>
              <Text style={styles.heroStatLabel}>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="جستجوی کد یا توضیحات…"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="characters"
            returnKeyType="search"
          />
          {search ? (
            <Pressable hitSlop={10} onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color={colors.mutedSoft} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          style={({ pressed }) => [styles.addFab, pressed && styles.pressed]}
          onPress={() => navigation.navigate("DiscountCreate")}
          accessibilityLabel="کد تخفیف جدید"
        >
          <LinearGradient
            colors={[colors.primary, "#FF8A3D"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.addFabInner}
          >
            <Ionicons name="add" size={22} color={colors.primary} />
          </LinearGradient>
        </Pressable>
      </View>

      <View style={styles.statusChips}>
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
      </View>

      <View style={styles.listHead}>
        <Text style={styles.listTitle}>کدهای تخفیف</Text>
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
        title="تخفیف‌ها"
        subtitle="مدیریت کدهای تخفیف فروشگاه"
        icon="pricetag"
      />

      {loading && items.length === 0 ? (
        <View style={styles.skeletons}>
          {[0, 1, 2].map((index) => (
            <View key={index} style={styles.skeletonCard}>
              <View style={[styles.skeletonLine, { width: "40%" }]} />
              <View style={[styles.skeletonLine, { width: "72%", marginTop: 10 }]} />
              <View style={[styles.skeletonLine, { width: "55%", marginTop: 10 }]} />
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={items}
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
            totalPages > 1 ? (
              <View style={styles.pager}>
                <Pressable
                  disabled={page <= 1}
                  onPress={() => goToPage(page - 1)}
                  style={({ pressed }) => [
                    styles.pagerBtn,
                    page <= 1 && styles.pagerBtnDisabled,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={15}
                    color={page <= 1 ? colors.mutedSoft : colors.fg}
                  />
                  <Text
                    style={[
                      styles.pagerBtnText,
                      page <= 1 && styles.pagerBtnTextDisabled,
                    ]}
                  >
                    قبلی
                  </Text>
                </Pressable>

                <View style={styles.pagerInfo}>
                  <Text style={styles.pagerTitle}>
                    صفحه {toFaDigits(page)} از {toFaDigits(totalPages)}
                  </Text>
                  <Text style={styles.pagerRange}>{toFaDigits(total)} کد</Text>
                </View>

                <Pressable
                  disabled={page >= totalPages}
                  onPress={() => goToPage(page + 1)}
                  style={({ pressed }) => [
                    styles.pagerBtn,
                    page >= totalPages && styles.pagerBtnDisabled,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.pagerBtnText,
                      page >= totalPages && styles.pagerBtnTextDisabled,
                    ]}
                  >
                    بعدی
                  </Text>
                  <Ionicons
                    name="chevron-back"
                    size={15}
                    color={page >= totalPages ? colors.mutedSoft : colors.fg}
                  />
                </Pressable>
              </View>
            ) : null
          }
          renderItem={({ item }) => {
            const meta = DISCOUNT_STATUS_META[item.status] ?? {
              label: item.status,
              badge: "muted" as const,
            };

            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.codeBlock}>
                    <View style={styles.codeRow}>
                      <Ionicons name="pricetag-outline" size={13} color={colors.accent} />
                      <Text style={styles.code}>{item.code}</Text>
                    </View>
                    <Text style={styles.description} numberOfLines={2}>
                      {item.description || "بدون توضیحات"}
                    </Text>
                  </View>
                  <Badge label={meta.label} color={meta.badge} />
                </View>

                <View style={styles.metaRow}>
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipText}>
                      {DISCOUNT_TYPE_LABELS[item.type] ?? item.type}
                    </Text>
                  </View>
                  <View style={styles.valueChip}>
                    <Text style={styles.valueChipText}>{discountTypeText(item)}</Text>
                  </View>
                  <View style={styles.metaChip}>
                    <Ionicons name="people-outline" size={11} color={colors.secondary} />
                    <Text style={styles.metaChipText}>{discountUsageText(item)}</Text>
                  </View>
                </View>

                <View style={styles.metaRow}>
                  <View style={styles.metaChip}>
                    <Ionicons name="calendar-outline" size={11} color={colors.muted} />
                    <Text style={styles.metaChipText}>
                      {formatJalaliDate(item.expiresAt)}
                    </Text>
                  </View>
                  {item.minOrderAmount ? (
                    <View style={styles.metaChip}>
                      <Ionicons name="cart-outline" size={11} color={colors.violet} />
                      <Text style={styles.metaChipText}>
                        از {formatPrice(item.minOrderAmount)} تومان
                      </Text>
                    </View>
                  ) : null}
                </View>

                {deleteTarget?.id === item.id ? (
                  <View style={styles.confirmRow}>
                    <Text style={styles.confirmText}>
                      کد «{item.code}» برای همیشه حذف می‌شود؟
                    </Text>
                    <View style={styles.confirmActions}>
                      <Pressable
                        style={[styles.confirmBtn, { backgroundColor: colors.danger }]}
                        onPress={remove}
                        disabled={deleting}
                      >
                        {deleting ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : (
                          <Text style={[styles.confirmBtnText, { color: "#fff" }]}>حذف کد</Text>
                        )}
                      </Pressable>
                      <Pressable
                        style={[
                          styles.confirmBtn,
                          {
                            backgroundColor: colors.surface2,
                            borderWidth: 1,
                            borderColor: colors.border,
                          },
                        ]}
                        onPress={() => setDeleteTarget(null)}
                        disabled={deleting}
                      >
                        <Text style={[styles.confirmBtnText, { color: colors.muted }]}>انصراف</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                                    <View style={styles.actions}>
                    <ListActionButton icon="create-outline" label="ویرایش" tone="secondary" onPress={() => navigation.navigate("DiscountEdit", { id: item.id })} />
                    <ListActionButton icon="trash-outline" label="حذف" tone="danger" onPress={() => setDeleteTarget(item)} />
                  </View>
                )}
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <LinearGradient
                colors={["rgba(233,160,11,0.3)", "rgba(34,211,238,0.14)"]}
                style={styles.emptyIcon}
              >
                <Ionicons name="pricetag-outline" size={24} color={colors.fg} />
              </LinearGradient>
              <Text style={styles.emptyTitle}>
                {hasFilters
                  ? "کدی با این مشخصات پیدا نشد"
                  : "هنوز کد تخفیفی ساخته نشده است"}
              </Text>
              <Text style={styles.emptyText}>
                {hasFilters
                  ? "جستجو یا فیلترها را تغییر دهید."
                  : "با دکمهٔ + یک کد تخفیف درصدی یا مبلغ ثابت بسازید."}
              </Text>
              {hasFilters ? (
                <Pressable style={styles.emptyBtn} onPress={clearFilters}>
                  <Text style={styles.emptyBtnText}>پاک کردن فیلترها</Text>
                </Pressable>
              ) : null}
            </View>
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
    pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },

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
      backgroundColor: "rgba(233,160,11,0.14)",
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
    eyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent },
    eyebrow: { color: colors.accent, fontSize: 11, fontWeight: "800", letterSpacing: 0.6 },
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
    heroStats: { flexDirection: "row-reverse", gap: 6, marginTop: spacing.md },
    heroStat: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      paddingVertical: 8,
      borderRadius: radius.md,
      backgroundColor: colors.heroChipBg,
      borderWidth: 1,
      borderColor: colors.heroChipBorder,
    },
    heroStatDot: { width: 5, height: 5, borderRadius: 3 },
    heroStatValue: { color: colors.fg, fontSize: 11.5, fontWeight: "800" },
    heroStatLabel: { color: colors.muted, fontSize: 9.5, fontWeight: "600" },

    toolbar: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
    },
    searchBox: {
      flex: 1,
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 8,
      height: 48,
      backgroundColor: colors.surface2,
      borderRadius: radius.xl,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    searchInput: { flex: 1, paddingVertical: 0, fontSize: 13.5 },
    addFab: { borderRadius: radius.lg, overflow: "hidden", ...shadow.tint },
    addFabInner: {
      width: 48,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
    },

    statusChips: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
    },
    chip: {
      paddingHorizontal: 13,
      paddingVertical: 8,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    chipActive: { backgroundColor: colors.accentSoft, borderColor: "rgba(233,160,11,0.4)" },
    chipText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
    chipTextActive: { color: colors.accent },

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

    skeletons: { padding: spacing.lg, gap: spacing.md },
    skeletonCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
    },
    skeletonLine: { height: 10, borderRadius: 6, backgroundColor: colors.surface2 },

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
    },
    codeBlock: { flex: 1 },
    codeRow: { flexDirection: "row-reverse", alignItems: "center", gap: 5 },
    code: {
      color: colors.fg,
      fontSize: 14,
      fontWeight: "900",
      letterSpacing: 0.6,
      textAlign: "right",
    },
    description: {
      color: colors.muted,
      fontSize: 11.5,
      lineHeight: 17,
      marginTop: 4,
      textAlign: "right",
    },

    metaRow: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 6, marginTop: 8 },
    metaChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: radius.md,
      backgroundColor: colors.surface2,
    },
    metaChipText: { color: colors.fgSoft, fontSize: 10.5, fontWeight: "700" },
    valueChip: {
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: radius.md,
      backgroundColor: colors.accentSoft,
    },
    valueChipText: { color: colors.accent, fontSize: 11, fontWeight: "900" },

    actions: { flexDirection: "row-reverse", gap: spacing.sm, marginTop: spacing.md },
    actionBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingVertical: 9,
      borderRadius: radius.md,
      borderWidth: 1,
    },
    actionText: { fontSize: 11.5, fontWeight: "800" },

    pager: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
      marginHorizontal: spacing.lg,
      marginTop: spacing.xs,
      marginBottom: spacing.lg,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.sm,
      borderRadius: radius.xl,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    pagerBtn: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    pagerBtnDisabled: { opacity: 0.5 },
    pagerBtnText: { color: colors.fg, fontSize: 12, fontWeight: "800" },
    pagerBtnTextDisabled: { color: colors.mutedSoft },
    pagerInfo: { flex: 1, alignItems: "center" },
    pagerTitle: { color: colors.fg, fontSize: 12, fontWeight: "800" },
    pagerRange: { color: colors.muted, fontSize: 10.5, fontWeight: "600", marginTop: 2 },

    empty: { alignItems: "center", paddingHorizontal: spacing.xl, paddingVertical: spacing.xxl },
    emptyIcon: {
      width: 58,
      height: 58,
      borderRadius: 29,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: spacing.md,
    },
    emptyTitle: { color: colors.fg, fontSize: 14, fontWeight: "800", textAlign: "center" },
    emptyText: {
      color: colors.muted,
      fontSize: 12,
      lineHeight: 20,
      textAlign: "center",
      marginTop: 6,
    },
    emptyBtn: {
      marginTop: spacing.md,
      paddingHorizontal: 16,
      paddingVertical: 9,
      borderRadius: radius.full,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: "rgba(255,45,111,0.3)",
    },
    emptyBtnText: { color: colors.primary, fontSize: 11.5, fontWeight: "800" },

    confirmRow: {
      marginTop: spacing.md,
      paddingTop: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      gap: spacing.sm,
    },
    confirmText: {
      color: colors.fgSoft,
      fontSize: 11.5,
      fontWeight: "700",
      lineHeight: 18,
      textAlign: "right",
    },
    confirmActions: { flexDirection: "row-reverse", gap: spacing.sm },
    confirmBtn: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 9,
      borderRadius: radius.md,
    },
    confirmBtnText: { fontSize: 11.5, fontWeight: "800" },
  });
