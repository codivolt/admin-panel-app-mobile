import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";

import {
  createProduct,
  deleteProduct,
  getProducts,
  imageFormData,
  resolveImage,
  updateProduct,
  uploadProductImage,
} from "../api/client";
import type { Product } from "../api/types";
import type { RootStackParamList } from "../navigation/types";
import { AdminHeader } from "../components/AdminHeader";
import { ConfirmDeleteBar } from "../components/ConfirmDeleteBar";
import { EmptyState } from "../components/EmptyState";
import { ListPager } from "../components/ListPager";
import { ListSkeleton } from "../components/ListSkeleton";
import { SearchField } from "../components/SearchField";
import { ListActionButton } from "../components/ListActionButton";
import { Badge } from "../components/Badge";
import { BulkPriceModal } from "../components/BulkPriceModal";
import { notifyError } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { formatPrice, toFaDigits } from "../utils/format";

const AVATAR_GRADIENTS: readonly (readonly [string, string])[] = [
  ["#FF2D6F", "#FF8A3D"],
  ["#22D3EE", "#8B5CF6"],
  ["#FFD43B", "#F59E0B"],
  ["#34D399", "#0891B2"],
];

type Nav = NativeStackNavigationProp<RootStackParamList>;

const FILTERS = [
  { key: "all", label: "همه", icon: "apps-outline" },
  { key: "inStock", label: "موجود", icon: "checkmark-circle-outline" },
  { key: "outOfStock", label: "ناموجود", icon: "close-circle-outline" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export function ProductsScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const navigation = useNavigation<Nav>();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [bulkPriceVisible, setBulkPriceVisible] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [failed, setFailed] = useState(false);
  const hasLoadedOnce = useRef(false);

  const load = async (
    targetPage = page,
    mode: "initial" | "refresh" | "quiet" = "initial",
    q = search,
  ) => {
    setFailed(false);
    if (mode === "refresh") setRefreshing(true);
    else if (mode === "initial") setLoading(true);
    try {
      const res: any = await getProducts(targetPage, 20, {
        isActive: true,
        search: q,
      });
      setProducts(res.data ?? res ?? []);
      setTotalPages(Math.max(1, res.totalPages ?? 1));
      setTotal(res.total ?? (res.data ?? []).length);
      setPage(targetPage);
      hasLoadedOnce.current = true;
    } catch {
      if (mode === "initial" && !hasLoadedOnce.current) setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => load(1, "initial", search), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const openNew = () => navigation.navigate("ProductCreate");

  const openEdit = (p: Product) => navigation.navigate("ProductEdit", { id: p.id });

  const remove = async (id: string) => {
    setBusyId(id);
    try {
      await deleteProduct(id);
      setProducts((cur) => cur.filter((p) => p.id !== id));
      setConfirmId(null);
      setTotal((t) => Math.max(0, t - 1));
    } catch {
      // backend may block delete
    } finally {
      setBusyId(null);
    }
  };

  const inStockCount = products.filter((p) => p.stock > 0).length;
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;

  const visible = products.filter((p) => {
    if (filter === "inStock" && p.stock <= 0) return false;
    if (filter === "outOfStock" && p.stock > 0) return false;
    return true;
  });

  const goToPage = (next: number) => {
    const target = Math.min(Math.max(1, next), totalPages);
    if (target === page) return;
    setConfirmId(null);
    load(target, "initial");
  };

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
            <Ionicons name="cube" size={22} color={colors.primary} />
          </View>
          <View style={styles.heroTopText}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>کاتالوگ فروشگاه</Text>
            </View>
            <Text style={styles.heroHint}>محصولات، قیمت‌ها و موجودی را یک‌جا مدیریت کنید</Text>
          </View>
        </View>

        <View style={styles.heroNumberRow}>
          <Text style={styles.heroNumber}>{toFaDigits(total)}</Text>
          <Text style={styles.heroUnit}>محصول</Text>
        </View>

        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: colors.success }]} />
            <Text style={styles.heroStatValue}>{toFaDigits(inStockCount)}</Text>
            <Text style={styles.heroStatLabel}>موجود</Text>
          </View>
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: colors.danger }]} />
            <Text style={styles.heroStatValue}>{toFaDigits(outOfStockCount)}</Text>
            <Text style={styles.heroStatLabel}>ناموجود</Text>
          </View>
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: colors.secondary }]} />
            <Text style={styles.heroStatValue}>{toFaDigits(visible.length)}</Text>
            <Text style={styles.heroStatLabel}>این صفحه</Text>
          </View>
        </View>

        <View style={styles.ctaRow}>
          <Pressable
            onPress={openNew}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.ctaButton,
              pressed && styles.ctaPressed,
            ]}
          >
            <LinearGradient
              colors={[colors.primary, "#FF8A3D"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.ctaGradient}
            >
              <Ionicons name="add-circle" size={15} color="#0b0b12" />
              <Text style={[styles.ctaText, styles.addButtonText]} numberOfLines={1}>
                افزودن محصول جدید
              </Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            onPress={() => setBulkPriceVisible(true)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.ctaButton,
              pressed && styles.ctaPressed,
            ]}
          >
            <LinearGradient
              colors={[colors.secondary, colors.accent]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.ctaGradient}
            >
              <Ionicons name="pricetag" size={15} color="#fff" />
              <Text style={styles.ctaText} numberOfLines={1}>
                ویرایش دسته‌جمعی
              </Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>

      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder="جستجوی نام محصول…"
      />

      <View style={styles.filters}>
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Ionicons
                name={f.icon as keyof typeof Ionicons.glyphMap}
                size={14}
                color={active ? colors.primary : colors.muted}
              />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.listHead}>
        <Text style={styles.listTitle}>محصولات</Text>
        <Text style={styles.listCount}>
          {visible.length
            ? `${toFaDigits(visible.length)} مورد`
            : "۰ مورد"}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <AdminHeader title="محصولات" subtitle="مدیریت محصولات فروشگاه" icon="cube" />

      {loading && products.length === 0 ? (
        <ListSkeleton count={4} leading="avatar" />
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
          data={visible}
          keyExtractor={(i) => i.id}
          ListHeaderComponent={header}
          ListFooterComponent={
            <ListPager page={page} pageCount={totalPages} onChange={goToPage} />
          }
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
          renderItem={({ item, index }) => {
            const img = resolveImage(item.imageUrl);
            const gradient = AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length];
            const confirming = confirmId === item.id;
            const busy = busyId === item.id;

            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.avatar}>
                    {img ? (
                      <Image source={{ uri: img }} style={styles.avatarImage} resizeMode="cover" />
                    ) : (
                      <LinearGradient
                        colors={gradient}
                        start={{ x: 0, y: 1 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.avatarImage}
                      >
                        <Ionicons name="cube" size={24} color="rgba(11,11,18,0.85)" />
                      </LinearGradient>
                    )}
                  </View>

                  <View style={styles.cardBody}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.price}>{formatPrice(item.price)} تومان</Text>

                    <View style={styles.metaRow}>
                      <View
                        style={[
                          styles.statusPill,
                          { backgroundColor: item.stock > 0 ? colors.successBg : colors.dangerBg },
                        ]}
                      >
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: item.stock > 0 ? colors.success : colors.danger },
                          ]}
                        />
                        <Text
                          style={[
                            styles.statusText,
                            { color: item.stock > 0 ? colors.success : colors.danger },
                          ]}
                        >
                          {item.stock > 0 ? `موجودی ${toFaDigits(item.stock)}` : "ناموجود"}
                        </Text>
                      </View>
                      {item.brand?.name ? (
                        <View style={styles.metaChip}>
                          <Ionicons name="business-outline" size={11} color={colors.secondary} />
                          <Text style={styles.metaText} numberOfLines={1}>
                            {item.brand.name}
                          </Text>
                        </View>
                      ) : null}
                      {item.category?.name ? (
                        <View style={styles.metaChip}>
                          <Ionicons name="folder-outline" size={11} color={colors.accent} />
                          <Text style={styles.metaText} numberOfLines={1}>
                            {item.category.name}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>

                {confirming ? (
                  <ConfirmDeleteBar
                    message={`«${item.name}» حذف شود؟`}
                    onCancel={() => setConfirmId(null)}
                    onConfirm={() => remove(item.id)}
                    busy={busy}
                  />
                ) : (
                  <View style={styles.actions}>
                    <ListActionButton icon="create-outline" label="ویرایش" tone="secondary" onPress={() => openEdit(item)} />
                    <ListActionButton icon="trash-outline" label="حذف" tone="danger" onPress={() => setConfirmId(item.id)} />
                  </View>
                )}
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={search ? "search" : "cube-outline"}
              title={search ? "محصولی با این مشخصات پیدا نشد" : "هنوز محصولی ثبت نشده"}
              text={
                search
                  ? "عبارت جستجو یا فیلتر را تغییر دهید."
                  : "اولین محصول فروشگاه را بسازید."
              }
              actionLabel={search ? "پاک کردن فیلترها" : undefined}
              onAction={
                search
                  ? () => {
                      setSearch("");
                      setFilter("all");
                    }
                  : undefined
              }
            />
          }
        />
      )}

      <BulkPriceModal
        visible={bulkPriceVisible}
        onClose={() => setBulkPriceVisible(false)}
        onSuccess={() => load(1, "initial")}
      />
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
    eyebrow: { color: colors.primary, fontSize: 11, fontWeight: "800", letterSpacing: 0.6 },
    heroHint: { color: colors.muted, fontSize: 11.5, marginTop: 3 },
    heroNumberRow: {
      flexDirection: "row-reverse",
      alignItems: "flex-end",
      justifyContent: "flex-start",
      gap: 8,
      marginTop: spacing.md,
    },
    heroNumber: { fontFamily: "Vazirmatn_900Black", color: colors.fg, fontSize: 40, lineHeight: 46 },
    heroUnit: { color: colors.fgSoft, fontSize: 13, fontWeight: "700", marginBottom: 7 },
    heroStats: { flexDirection: "row-reverse", gap: spacing.sm, marginTop: spacing.md },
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

    filters: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: 4,
    },
    chip: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    chipActive: { backgroundColor: colors.primarySoft, borderColor: "rgba(255,45,111,0.4)" },
    chipText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
    chipTextActive: { color: colors.primary },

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
    cardTop: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
    avatar: { width: 56, height: 56, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.surface2 },
    avatarImage: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
    cardBody: { flex: 1 },
    name: { color: colors.fg, fontSize: 14.5, fontWeight: "800", textAlign: "right" },
    price: { color: colors.primary, fontSize: 13, fontWeight: "700", marginTop: 2, textAlign: "right" },
    metaRow: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 6, marginTop: 6 },
    statusPill: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: radius.full,
    },
    statusDot: { width: 5, height: 5, borderRadius: 3 },
    statusText: { fontSize: 10, fontWeight: "800" },
    metaChip: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: radius.md,
      backgroundColor: colors.surface2,
      maxWidth: 150,
    },
    metaText: { color: colors.fgSoft, fontSize: 10, fontWeight: "700" },

    actions: { flexDirection: "row-reverse", gap: spacing.sm, marginTop: spacing.md },

    ctaRow: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      alignItems: "stretch",
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    ctaButton: {
      flexGrow: 1,
      flexBasis: 140,
      minWidth: 0,
      borderRadius: radius.xl,
      overflow: "hidden",
      ...shadow.tint,
    },
    ctaGradient: {
      minHeight: 48,
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: 8,
      paddingVertical: 12,
    },
    ctaText: {
      color: "#fff",
      fontWeight: "800",
      fontSize: 12.5,
      textAlign: "center",
    },
    addButtonText: { color: "#0b0b12" },
    ctaPressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  });
