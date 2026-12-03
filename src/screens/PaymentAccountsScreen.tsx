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

import { deletePaymentAccount, getPaymentAccounts } from "../api/client";
import type { PaymentAccount } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { ListActionButton } from "../components/ListActionButton";
import { Badge } from "../components/Badge";
import { notifyError, toast } from "../components/Toast";
import { Text } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { toFaDigits } from "../utils/format";
import {
  PAYMENT_TYPE_META,
  groupDigits,
  paymentAccountIdentifier,
} from "../utils/payments";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function PaymentAccountsScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const navigation = useNavigation<Nav>();
  const focusedOnce = useRef(false);

  const [items, setItems] = useState<PaymentAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;

  const load = async (mode: "initial" | "refresh" | "quiet" = "initial") => {
    if (mode === "refresh") setRefreshing(true);
    else if (mode === "initial") setLoading(true);
    try {
      setItems(await getPaymentAccounts());
    } catch {
      // the API layer already shows the error as a toast
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load("initial");
  }, []);

  useEffect(
    () =>
      navigation.addListener("focus", () => {
        if (!focusedOnce.current) {
          focusedOnce.current = true;
          return;
        }
        load("quiet");
      }),
    [navigation],
  );

  const remove = async (account: PaymentAccount) => {
    setBusyId(account.id);
    try {
      await deletePaymentAccount(account.id);
      setItems((current) => current.filter((item) => item.id !== account.id));
      setConfirmId(null);
      toast.success(`روش «${account.name}» حذف شد`);
    } catch (error) {
      notifyError(error);
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = items.filter((item) => item.isActive).length;
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const inactiveCount = items.length - activeCount;

  const heroStats = [
    { label: "فعال", value: activeCount, color: colors.success },
    { label: "غیرفعال", value: inactiveCount, color: colors.mutedSoft },
    {
      label: "کارت به کارت",
      value: items.filter((item) => item.type === "card_to_card").length,
      color: colors.primary,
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
            <Ionicons name="card" size={22} color={colors.primary} />
          </View>
          <View style={styles.heroTopText}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>حساب‌های واریز</Text>
            </View>
            <Text style={styles.heroHint}>
              روش‌های پرداخت و حساب‌هایی که مشتری مبلغ را به آن‌ها واریز می‌کند
            </Text>
          </View>
        </View>

        <View style={styles.heroNumberRow}>
          <Text style={styles.heroNumber}>{toFaDigits(items.length)}</Text>
          <Text style={styles.heroUnit}>روش پرداخت</Text>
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
        <View style={styles.toolbarTitleBlock}>
          <Text style={styles.listTitle}>روش‌های پرداخت</Text>
          <Text style={styles.listCount}>
            {items.length ? `${toFaDigits(items.length)} روش ثبت‌شده` : "۰ روش"}
          </Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
          onPress={() => navigation.navigate("PaymentCreate")}
        >
          <LinearGradient
            colors={[colors.primary, "#FF8A3D"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.addBtnInner}
          >
            <Ionicons name="add" size={16} color={colors.primary} />
            <Text style={styles.addBtnText}>روش جدید</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <AdminHeader
        title="روش‌های پرداخت"
        subtitle="مدیریت کارت‌ها و حساب‌های واریز"
        icon="card"
      />

      {loading && items.length === 0 ? (
        <View style={styles.skeletons}>
          {[0, 1, 2].map((index) => (
            <View key={index} style={styles.skeletonCard}>
              <View style={[styles.skeletonLine, { width: "48%" }]} />
              <View style={[styles.skeletonLine, { width: "70%", marginTop: 10 }]} />
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={paged}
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
          renderItem={({ item }) => {
            const meta = PAYMENT_TYPE_META[item.type] ?? {
              label: item.type,
              icon: "card-outline" as const,
              badge: "muted" as const,
            };
            const identifier = paymentAccountIdentifier(item);
            const confirming = confirmId === item.id;

            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.nameBlock}>
                    <View style={styles.typeIcon}>
                      <Ionicons name={meta.icon} size={19} color={colors.success} />
                    </View>
                    <View style={styles.nameTextBlock}>
                      <Text style={styles.name} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <View style={styles.subRow}>
                        <Badge label={meta.label} color={meta.badge} />
                        <Text style={styles.sortOrder}>
                          ترتیب {toFaDigits(item.sortOrder ?? 0)}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <Badge
                    label={item.isActive ? "فعال" : "غیرفعال"}
                    color={item.isActive ? "success" : "muted"}
                  />
                </View>

                {identifier ? (
                  <View style={styles.identifierRow}>
                    <Ionicons name="keypad-outline" size={12} color={colors.muted} />
                    <Text style={styles.identifier}>
                      {item.type === "card_to_card"
                        ? groupDigits(identifier)
                        : identifier}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.detailsRow}>
                  {item.bankName ? (
                    <Text style={styles.detailChip}>
                      بانک: {item.bankName}
                    </Text>
                  ) : null}
                  {item.accountHolder ? (
                    <Text style={styles.detailChip}>
                      صاحب حساب: {item.accountHolder}
                    </Text>
                  ) : null}
                </View>

                {confirming ? (
                  <View style={styles.confirmRow}>
                    <Text style={styles.confirmText}>
                      «{item.name}» حذف شود؟
                    </Text>
                    <View style={styles.confirmActions}>
                      <Pressable
                        style={[styles.confirmBtn, { backgroundColor: colors.danger }]}
                        onPress={() => remove(item)}
                        disabled={busyId === item.id}
                      >
                        {busyId === item.id ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : (
                          <Text style={[styles.confirmBtnText, { color: "#fff" }]}>
                            حذف
                          </Text>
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
                        onPress={() => setConfirmId(null)}
                        disabled={busyId === item.id}
                      >
                        <Text style={[styles.confirmBtnText, { color: colors.muted }]}>
                          انصراف
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <View style={styles.actions}>
                    <ListActionButton icon="create-outline" label="ویرایش" tone="secondary" onPress={() => navigation.navigate("PaymentEdit", { id: item.id })} />
                    <ListActionButton icon="trash-outline" label="حذف" tone="danger" onPress={() => setConfirmId(item.id)} />
                  </View>
                )}
              </View>
            );
          }}
          ListFooterComponent={
            pageCount > 1 ? (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, paddingVertical: 10 }}>
                <Pressable style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border, opacity: currentPage <= 1 ? 0.4 : 1 }} onPress={() => currentPage > 1 && setPage((p) => Math.max(1, p - 1))} disabled={currentPage <= 1}>
                  <Text style={{ color: colors.fg, fontSize: 12, fontWeight: "700" }}>قبلی</Text>
                </Pressable>
                <Text style={{ color: colors.muted, fontSize: 12, fontWeight: "700" }}>{currentPage} از {pageCount}</Text>
                <Pressable style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border, opacity: currentPage >= pageCount ? 0.4 : 1 }} onPress={() => currentPage < pageCount && setPage((p) => Math.min(pageCount, p + 1))} disabled={currentPage >= pageCount}>
                  <Text style={{ color: colors.fg, fontSize: 12, fontWeight: "700" }}>بعدی</Text>
                </Pressable>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <LinearGradient
                colors={["rgba(5,150,105,0.3)", "rgba(34,211,238,0.14)"]}
                style={styles.emptyIcon}
              >
                <Ionicons name="card-outline" size={24} color={colors.fg} />
              </LinearGradient>
              <Text style={styles.emptyTitle}>هیچ روش پرداختی تعریف نشده است</Text>
              <Text style={styles.emptyText}>
                برای پرداخت کارت به کارت، شبا یا ارز دیجیتال، حساب واریز بسازید.
              </Text>
              <Pressable
                style={styles.emptyBtn}
                onPress={() => navigation.navigate("PaymentCreate")}
              >
                <Text style={styles.emptyBtnText}>افزودن روش پرداخت</Text>
              </Pressable>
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
      backgroundColor: "rgba(5,150,105,0.16)",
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
    eyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
    eyebrow: { color: colors.success, fontSize: 11, fontWeight: "800", letterSpacing: 0.6 },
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
      justifyContent: "space-between",
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
      marginBottom: spacing.sm,
    },
    toolbarTitleBlock: { flex: 1 },
    listTitle: { color: colors.fg, fontSize: 15, fontWeight: "800", textAlign: "right" },
    listCount: { color: colors.muted, fontSize: 11, fontWeight: "700", marginTop: 2, textAlign: "right" },
    addBtn: { borderRadius: radius.lg, overflow: "hidden", ...shadow.tint },
    addBtnInner: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    addBtnText: { color: "#0b0b12", fontSize: 11.5, fontWeight: "900" },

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
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
    },
    nameBlock: { flex: 1, flexDirection: "row-reverse", alignItems: "center", gap: 10 },
    typeIcon: {
      width: 42,
      height: 42,
      borderRadius: radius.lg,
      backgroundColor: colors.successBg,
      alignItems: "center",
      justifyContent: "center",
    },
    nameTextBlock: { flex: 1 },
    name: { color: colors.fg, fontSize: 13.5, fontWeight: "800", textAlign: "right" },
    subRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 6,
      marginTop: 4,
      flexWrap: "wrap",
    },
    sortOrder: { color: colors.mutedSoft, fontSize: 9.5, fontWeight: "600" },

    identifierRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 6,
      marginTop: spacing.sm,
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderRadius: radius.md,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    identifier: {
      flex: 1,
      color: colors.fgSoft,
      fontSize: 11.5,
      fontWeight: "700",
      letterSpacing: 0.5,
      textAlign: "right",
    },

    detailsRow: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: 6,
      marginTop: spacing.sm,
    },
    detailChip: {
      color: colors.muted,
      fontSize: 10.5,
      fontWeight: "600",
      backgroundColor: colors.surface2,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: radius.sm,
      overflow: "hidden",
    },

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

    confirmRow: {
      marginTop: spacing.md,
      paddingTop: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      gap: spacing.sm,
    },
    confirmText: { color: colors.fgSoft, fontSize: 11.5, fontWeight: "700", textAlign: "right" },
    confirmActions: { flexDirection: "row-reverse", gap: spacing.sm },
    confirmBtn: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 9,
      borderRadius: radius.md,
    },
    confirmBtnText: { fontSize: 11.5, fontWeight: "800" },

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
  });
