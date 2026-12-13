import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";

import { deleteWarehouse, getWarehouses, type Warehouse } from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { Badge } from "../components/Badge";
import { ConfirmDeleteBar } from "../components/ConfirmDeleteBar";
import { EmptyState } from "../components/EmptyState";
import { ListActionButton } from "../components/ListActionButton";
import { ListPager } from "../components/ListPager";
import { ListSkeleton } from "../components/ListSkeleton";
import { PrimaryButton } from "../components/PrimaryButton";
import { SearchField } from "../components/SearchField";
import { notifyError, toast } from "../components/Toast";
import { Text } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { toFaDigits } from "../utils/format";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PAGE_SIZE = 8;

export function WarehousesScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const navigation = useNavigation<Nav>();
  const focusedOnce = useRef(false);
  const listRef = useRef<FlatList<any>>(null);

  const [items, setItems] = useState<Warehouse[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [failed, setFailed] = useState(false);
  const hasLoadedOnce = useRef(false);

  const load = async (
    q = search,
    mode: "initial" | "refresh" | "quiet" = "initial",
  ) => {
    setFailed(false);
    if (mode === "refresh") setRefreshing(true);
    else if (mode === "initial") setLoading(true);
    try {
      const res = await getWarehouses(1, 100, q);
      setItems(res.data ?? []);
      hasLoadedOnce.current = true;
    } catch {
      if (mode === "initial" && !hasLoadedOnce.current) setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void load("", "initial");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setPage(1);
    const timer = setTimeout(() => void load(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(
    () =>
      navigation.addListener("focus", () => {
        if (!focusedOnce.current) {
          focusedOnce.current = true;
          return;
        }
        void load(search, "quiet");
      }),
    [navigation, search],
  );

  const remove = async (warehouse: Warehouse) => {
    setBusyId(warehouse.id);
    try {
      await deleteWarehouse(warehouse.id);
      setItems((current) => current.filter((item) => item.id !== warehouse.id));
      setConfirmId(null);
      toast.success(`انبار «${warehouse.name}» حذف شد`);
    } catch (error) {
      notifyError(error);
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = items.filter((item) => item.isActive).length;
  const productCount = items.reduce(
    (sum, item) => sum + (item.productCount ?? 0),
    0,
  );
  const totalQuantity = items.reduce(
    (sum, item) => sum + (item.totalQuantity ?? 0),
    0,
  );

  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = items.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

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
            <Ionicons name="archive" size={22} color={colors.primary} />
          </View>
          <View style={styles.heroTopText}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>مدیریت موجودی</Text>
            </View>
            <Text style={styles.heroHint}>
              انبارها را بسازید و محصولات هر انبار را مشخص کنید
            </Text>
          </View>
        </View>

        <View style={styles.heroNumberRow}>
          <Text style={styles.heroNumber}>{toFaDigits(items.length)}</Text>
          <Text style={styles.heroUnit}>انبار</Text>
        </View>

        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <View
              style={[
                styles.heroStatDot,
                { backgroundColor: colors.success },
              ]}
            />
            <Text style={styles.heroStatValue}>
              {toFaDigits(activeCount)}
            </Text>
            <Text style={styles.heroStatLabel}>فعال</Text>
          </View>
          <View style={styles.heroStat}>
            <View
              style={[
                styles.heroStatDot,
                { backgroundColor: colors.secondary },
              ]}
            />
            <Text style={styles.heroStatValue}>
              {toFaDigits(productCount)}
            </Text>
            <Text style={styles.heroStatLabel}>محصول</Text>
          </View>
          <View style={styles.heroStat}>
            <View
              style={[
                styles.heroStatDot,
                { backgroundColor: colors.accent },
              ]}
            />
            <Text style={styles.heroStatValue}>
              {toFaDigits(totalQuantity)}
            </Text>
            <Text style={styles.heroStatLabel}>موجودی</Text>
          </View>
        </View>

        <PrimaryButton
          label="افزودن انبار جدید"
          onPress={() => navigation.navigate("WarehouseCreate")}
          icon="add-circle"
          style={styles.ctaWrap}
        />
      </View>

      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder="جستجوی نام یا آدرس انبار…"
      />

      <View style={styles.listHead}>
        <Text style={styles.listTitle}>انبارها</Text>
        <Text style={styles.listCount}>
          {items.length
            ? `${toFaDigits(currentPage === 1 ? 1 : (currentPage - 1) * PAGE_SIZE + 1)}–${toFaDigits(Math.min(currentPage * PAGE_SIZE, items.length))} از ${toFaDigits(items.length)}`
            : "۰ مورد"}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <AdminHeader
        title="انبارها"
        subtitle="مدیریت انبار و موجودی محصولات"
        icon="archive"
      />

      {loading && items.length === 0 ? (
        <ListSkeleton count={3} lines={["55%", "80%"]} />
      ) : !loading && failed ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="لیست بارگذاری نشد"
          text="اتصال به سرور برقرار نبود. دوباره تلاش کنید."
          actionLabel="تلاش دوباره"
          onAction={() => load(search, "initial")}
        />
      ) : (
        <FlatList
          ref={listRef}
          data={paged}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={header}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load(search, "refresh")}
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
                      <Ionicons
                        name="home"
                        size={18}
                        color={colors.primary}
                      />
                    </View>
                    <View style={styles.nameTextBlock}>
                      <Text style={styles.name} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.address} numberOfLines={1}>
                        {item.address || "بدون آدرس"}
                      </Text>
                    </View>
                  </View>
                  <Badge
                    label={item.isActive ? "فعال" : "غیرفعال"}
                    color={item.isActive ? "success" : "muted"}
                  />
                </View>

                <View style={styles.chips}>
                  <View style={styles.chip}>
                    <Ionicons
                      name="cube-outline"
                      size={12}
                      color={colors.secondary}
                    />
                    <Text style={styles.chipText}>
                      {toFaDigits(item.productCount ?? 0)} محصول
                    </Text>
                  </View>
                  <View style={styles.chip}>
                    <Ionicons
                      name="layers-outline"
                      size={12}
                      color={colors.accent}
                    />
                    <Text style={styles.chipText}>
                      {toFaDigits(item.totalQuantity ?? 0)} موجودی
                    </Text>
                  </View>
                </View>

                {confirming ? (
                  <ConfirmDeleteBar
                    message={`«${item.name}» و محصولات داخلش حذف شود؟`}
                    onCancel={() => setConfirmId(null)}
                    onConfirm={() => void remove(item)}
                    busy={busyId === item.id}
                  />
                ) : (
                  <View style={styles.actions}>
                    <ListActionButton
                      icon="cube-outline"
                      label="مدیریت محصولات"
                      tone="primary"
                      onPress={() =>
                        navigation.navigate("WarehouseDetail", {
                          id: item.id,
                          name: item.name,
                        })
                      }
                      style={{ flex: 2 }}
                    />
                    <ListActionButton
                      icon="create-outline"
                      tone="secondary"
                      onPress={() =>
                        navigation.navigate("WarehouseEdit", { id: item.id })
                      }
                    />
                    <ListActionButton
                      icon="trash-outline"
                      tone="danger"
                      onPress={() => setConfirmId(item.id)}
                    />
                  </View>
                )}
              </View>
            );
          }}
          ListFooterComponent={
            <ListPager
              page={currentPage}
              pageCount={pageCount}
              onChange={(next) => {
                const target = Math.min(Math.max(1, next), pageCount);
                if (target === currentPage) return;
                setPage(target);
                listRef.current?.scrollToOffset({ offset: 0, animated: true });
              }}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={search ? "search" : "archive-outline"}
              title={
                search
                  ? "انباری با این مشخصات پیدا نشد"
                  : "هنوز انباری ساخته نشده"
              }
              text={
                search
                  ? "عبارت جستجو را تغییر دهید."
                  : "اولین انبار را بسازید و محصولات را داخل آن بچینید."
              }
              actionLabel={search ? "پاک کردن جستجو" : "افزودن انبار"}
              onAction={
                search
                  ? () => setSearch("")
                  : () => navigation.navigate("WarehouseCreate")
              }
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
    heroTop: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.md,
    },
    heroIcon: {
      width: 46,
      height: 46,
      borderRadius: radius.lg,
      alignItems: "center",
      justifyContent: "center",
    },
    heroTopText: { flex: 1 },
    eyebrowRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 6,
    },
    eyebrowDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.primary,
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.6,
    },
    heroHint: { color: colors.muted, fontSize: 11.5, marginTop: 3 },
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
      fontSize: 38,
      lineHeight: 44,
    },
    heroUnit: {
      color: colors.fgSoft,
      fontSize: 13,
      fontWeight: "700",
      marginBottom: 7,
    },
    heroStats: {
      flexDirection: "row-reverse",
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    heroStat: {
      flex: 1,
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingVertical: 8,
      borderRadius: radius.md,
      backgroundColor: colors.heroChipBg,
      borderWidth: 1,
      borderColor: colors.heroChipBorder,
    },
    heroStatDot: { width: 5, height: 5, borderRadius: 3 },
    heroStatValue: { color: colors.fg, fontSize: 12.5, fontWeight: "800" },
    heroStatLabel: { color: colors.muted, fontSize: 10.5, fontWeight: "600" },
    ctaWrap: {
      marginTop: spacing.lg,
      borderRadius: radius.xl,
      overflow: "hidden",
    },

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
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
    },
    nameBlock: {
      flex: 1,
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 10,
    },
    initial: {
      width: 42,
      height: 42,
      borderRadius: radius.lg,
      backgroundColor: colors.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    nameTextBlock: { flex: 1 },
    name: {
      color: colors.fg,
      fontSize: 13.5,
      fontWeight: "800",
      textAlign: "right",
    },
    address: {
      color: colors.muted,
      fontSize: 10.5,
      fontWeight: "600",
      marginTop: 3,
      textAlign: "right",
    },
    chips: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: 6,
      marginTop: spacing.sm,
    },
    chip: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: radius.md,
      backgroundColor: colors.surface2,
    },
    chipText: { color: colors.fgSoft, fontSize: 10.5, fontWeight: "700" },
    actions: {
      flexDirection: "row-reverse",
      gap: spacing.sm,
      marginTop: spacing.md,
    },
  });
