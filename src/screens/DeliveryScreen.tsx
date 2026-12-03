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

import { deleteDeliveryMethod, getDeliveryMethods } from "../api/client";
import type { DeliveryMethod } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { ListActionButton } from "../components/ListActionButton";
import { Badge } from "../components/Badge";
import { notifyError, toast } from "../components/Toast";
import { Text } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { formatPrice, toFaDigits } from "../utils/format";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function DeliveryScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const navigation = useNavigation<Nav>();
  const focusedOnce = useRef(false);

  const [items, setItems] = useState<DeliveryMethod[]>([]);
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
      setItems(await getDeliveryMethods());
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

  const remove = async (method: DeliveryMethod) => {
    setBusyId(method.id);
    try {
      await deleteDeliveryMethod(method.id);
      setItems((current) => current.filter((item) => item.id !== method.id));
      setConfirmId(null);
      toast.success(`روش «${method.name}» حذف شد`);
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
      label: "ارزان‌ترین",
      value: items.length
        ? formatPrice(Math.min(...items.map((item) => Number(item.price) || 0)))
        : "—",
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
            <Ionicons name="car" size={22} color={colors.primary} />
          </View>
          <View style={styles.heroTopText}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>لجستیک فروشگاه</Text>
            </View>
            <Text style={styles.heroHint}>
              روش‌های ارسال کالا و هزینهٔ هر روش را مدیریت کنید
            </Text>
          </View>
        </View>

        <View style={styles.heroNumberRow}>
          <Text style={styles.heroNumber}>{toFaDigits(items.length)}</Text>
          <Text style={styles.heroUnit}>روش ارسال</Text>
        </View>

        <View style={styles.heroStats}>
          {heroStats.map((item) => (
            <View key={item.label} style={styles.heroStat}>
              <View style={[styles.heroStatDot, { backgroundColor: item.color }]} />
              <Text style={styles.heroStatValue} numberOfLines={1}>
                {typeof item.value === "number" ? toFaDigits(item.value) : item.value}
              </Text>
              <Text style={styles.heroStatLabel}>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.toolbarTitleBlock}>
          <Text style={styles.listTitle}>روش‌های ارسال</Text>
          <Text style={styles.listCount}>
            {items.length ? `${toFaDigits(items.length)} روش ثبت‌شده` : "۰ روش"}
          </Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
          onPress={() => navigation.navigate("DeliveryCreate")}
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
        title="روش‌های ارسال"
        subtitle="مدیریت هزینه و وضعیت ارسال"
        icon="car"
      />

      {loading && items.length === 0 ? (
        <View style={styles.skeletons}>
          {[0, 1, 2].map((index) => (
            <View key={index} style={styles.skeletonCard}>
              <View style={[styles.skeletonLine, { width: "45%" }]} />
              <View style={[styles.skeletonLine, { width: "68%", marginTop: 10 }]} />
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
            const confirming = confirmId === item.id;
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.nameBlock}>
                    <View style={styles.initial}>
                      <Text style={styles.initialText}>
                        {item.name.trim().charAt(0) || "؟"}
                      </Text>
                    </View>
                    <View style={styles.nameTextBlock}>
                      <Text style={styles.name} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <View style={styles.priceRow}>
                        <Ionicons name="cash-outline" size={12} color={colors.success} />
                        <Text style={styles.price}>
                          {formatPrice(Number(item.price) || 0)} تومان
                        </Text>
                      </View>
                    </View>
                  </View>
                  <Badge
                    label={item.isActive ? "فعال" : "غیرفعال"}
                    color={item.isActive ? "success" : "muted"}
                  />
                </View>

                <Text style={styles.description} numberOfLines={2}>
                  {item.description || "بدون توضیحات"}
                </Text>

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
                    <ListActionButton icon="create-outline" label="ویرایش" tone="secondary" onPress={() => navigation.navigate("DeliveryEdit", { id: item.id })} />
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
                colors={["rgba(34,211,238,0.28)", "rgba(233,160,11,0.14)"]}
                style={styles.emptyIcon}
              >
                <Ionicons name="car-outline" size={24} color={colors.fg} />
              </LinearGradient>
              <Text style={styles.emptyTitle}>هیچ روش ارسالی تعریف نشده است</Text>
              <Text style={styles.emptyText}>
                برای فعال شدن ارسال در چک‌اوت، حداقل یک روش ارسال بسازید.
              </Text>
              <Pressable
                style={styles.emptyBtn}
                onPress={() => navigation.navigate("DeliveryCreate")}
              >
                <Text style={styles.emptyBtnText}>افزودن روش ارسال</Text>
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
      backgroundColor: "rgba(34,211,238,0.14)",
    },
    heroGlowSecondary: {
      position: "absolute",
      bottom: -80,
      left: -60,
      width: 200,
      height: 200,
      borderRadius: 100,
      backgroundColor: "rgba(255,45,111,0.10)",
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
    eyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.secondary },
    eyebrow: { color: colors.secondary, fontSize: 11, fontWeight: "800", letterSpacing: 0.6 },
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
    initial: {
      width: 42,
      height: 42,
      borderRadius: radius.lg,
      backgroundColor: colors.secondarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    initialText: { color: colors.secondary, fontSize: 16, fontWeight: "900" },
    nameTextBlock: { flex: 1 },
    name: { color: colors.fg, fontSize: 13.5, fontWeight: "800", textAlign: "right" },
    priceRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 4,
      marginTop: 3,
    },
    price: { color: colors.success, fontSize: 11.5, fontWeight: "800" },

    description: {
      color: colors.muted,
      fontSize: 11.5,
      lineHeight: 18,
      marginTop: spacing.sm,
      textAlign: "right",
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
