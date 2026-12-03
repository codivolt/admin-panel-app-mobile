import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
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
import { PrimaryButton } from "../components/PrimaryButton";
import { ListActionButton } from "../components/ListActionButton";
import { Badge } from "../components/Badge";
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

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");

  const load = async (targetPage = page, mode: "initial" | "refresh" | "quiet" = "initial") => {
    if (mode === "refresh") setRefreshing(true);
    else if (mode === "initial") setLoading(true);
    try {
      const res: any = await getProducts(targetPage, 20);
      setProducts(res.data ?? res ?? []);
      setTotalPages(Math.max(1, res.totalPages ?? 1));
      setTotal(res.total ?? (res.data ?? []).length);
      setPage(targetPage);
    } catch {
      // keep previous list on failure
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load(1, "initial");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    if (search.trim() && !p.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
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
            <Text style={styles.heroStatValue}>{toFaDigits(products.length)}</Text>
            <Text style={styles.heroStatLabel}>این صفحه</Text>
          </View>
        </View>

        <PrimaryButton label="افزودن محصول جدید" onPress={openNew} icon="add-circle" style={styles.ctaWrap} />
      </View>

      <View style={styles.toolbar}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="جستجوی نام محصول…"
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <Pressable hitSlop={10} onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color={colors.mutedSoft} />
            </Pressable>
          ) : null}
        </View>
      </View>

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
        <View style={styles.skeletons}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={styles.skeletonCard}>
              <View style={styles.skeletonAvatar} />
              <View style={{ flex: 1, gap: 8 }}>
                <View style={[styles.skeletonLine, { width: "55%" }]} />
                <View style={[styles.skeletonLine, { width: "32%" }]} />
              </View>
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(i) => i.id}
          ListHeaderComponent={header}
          ListFooterComponent={
            totalPages > 1 ? (
              <View style={styles.pager}>
                <Pressable
                  style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
                  onPress={() => page > 1 && goToPage(page - 1)}
                  disabled={page <= 1}
                >
                  <Text style={styles.pageBtnText}>قبلی</Text>
                </Pressable>
                <Text style={styles.pageInfo}>
                  {toFaDigits(page)} از {toFaDigits(totalPages)}
                </Text>
                <Pressable
                  style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
                  onPress={() => page < totalPages && goToPage(page + 1)}
                  disabled={page >= totalPages}
                >
                  <Text style={styles.pageBtnText}>بعدی</Text>
                </Pressable>
              </View>
            ) : null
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
                  <View style={styles.confirmRow}>
                    <View style={styles.confirmTextWrap}>
                      <Ionicons name="alert-circle" size={16} color={colors.danger} />
                      <Text style={styles.confirmText} numberOfLines={2}>
                        «{item.name}» حذف شود؟
                      </Text>
                    </View>
                    <Pressable
                      style={[styles.confirmBtn, styles.cancelBtn]}
                      onPress={() => setConfirmId(null)}
                    >
                      <Text style={styles.cancelText}>انصراف</Text>
                    </Pressable>
                    <Pressable
                      style={[styles.confirmBtn, styles.deleteBtn]}
                      onPress={() => remove(item.id)}
                      disabled={busy}
                    >
                      {busy ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Text style={styles.deleteText}>حذف</Text>
                      )}
                    </Pressable>
                  </View>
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
            <View style={styles.empty}>
              <LinearGradient
                colors={["rgba(255,45,111,0.28)", "rgba(34,211,238,0.14)"]}
                style={styles.emptyIcon}
              >
                <Ionicons name={search ? "search" : "cube-outline"} size={24} color={colors.fg} />
              </LinearGradient>
              <Text style={styles.emptyTitle}>
                {search ? "محصولی با این مشخصات پیدا نشد" : "هنوز محصولی ثبت نشده"}
              </Text>
              <Text style={styles.emptyText}>
                {search
                  ? "عبارت جستجو یا فیلتر را تغییر دهید."
                  : "اولین محصول فروشگاه را بسازید."}
              </Text>
              {search ? (
                <Pressable
                  style={styles.emptyBtn}
                  onPress={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                >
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
      flexDirection: "row",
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
    ctaWrap: { marginTop: spacing.lg, borderRadius: radius.xl, overflow: "hidden" },
    cta: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      paddingVertical: 13,
      borderRadius: radius.xl,
    },
    ctaText: { color: "#0b0b12", fontSize: 13.5, fontWeight: "900" },

    toolbar: { flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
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
    searchInput: { flex: 1, paddingVertical: 0, fontSize: 13.5, color: colors.fg },

    filters: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: 4,
    },
    chip: {
      flexDirection: "row",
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

    skeletons: { padding: spacing.lg, gap: spacing.md },
    skeletonCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
    },
    skeletonAvatar: { width: 56, height: 56, borderRadius: radius.lg, backgroundColor: colors.surface2 },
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
    cardTop: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
    avatar: { width: 56, height: 56, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.surface2 },
    avatarImage: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
    cardBody: { flex: 1 },
    name: { color: colors.fg, fontSize: 14.5, fontWeight: "800", textAlign: "right" },
    price: { color: colors.primary, fontSize: 13, fontWeight: "700", marginTop: 2, textAlign: "right" },
    metaRow: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 6, marginTop: 6 },
    statusPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: radius.full,
    },
    statusDot: { width: 5, height: 5, borderRadius: 3 },
    statusText: { fontSize: 10, fontWeight: "800" },
    metaChip: {
      flexDirection: "row",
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

    confirmRow: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.sm, marginTop: spacing.md },
    confirmTextWrap: { flex: 1, flexDirection: "row-reverse", alignItems: "center", gap: 5 },
    confirmText: { flex: 1, color: colors.fgSoft, fontSize: 11.5, fontWeight: "700" },
    confirmBtn: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
      minWidth: 62,
    },
    cancelBtn: { backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border },
    cancelText: { color: colors.muted, fontSize: 11.5, fontWeight: "800" },
    deleteBtn: { backgroundColor: colors.danger },
    deleteText: { color: "#1a0505", fontSize: 11.5, fontWeight: "900" },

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
    emptyText: { color: colors.muted, fontSize: 12, lineHeight: 20, textAlign: "center", marginTop: 6 },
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

    pager: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
      paddingVertical: 10,
      marginHorizontal: spacing.lg,
      marginBottom: spacing.lg,
    },
    pageBtn: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: radius.md,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    pageBtnDisabled: { opacity: 0.4 },
    pageBtnText: { color: colors.fg, fontSize: 12, fontWeight: "700" },
    pageInfo: { color: colors.muted, fontSize: 12, fontWeight: "700" },

    overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "flex-end" },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: radius.xxl,
      borderTopRightRadius: radius.xxl,
      padding: spacing.lg,
      gap: spacing.sm,
    },
    modalTitle: { fontSize: 18, fontWeight: "800", marginBottom: spacing.sm, color: colors.fg },
    label: { color: colors.muted, fontSize: 12, marginTop: spacing.sm },
    input: {
      backgroundColor: colors.surface2,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      color: colors.fg,
      fontFamily: "Vazirmatn_400Regular",
      textAlign: "right",
      writingDirection: "rtl",
    },
    imageBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: colors.secondary,
      borderRadius: radius.lg,
      padding: spacing.md,
      marginTop: spacing.sm,
    },
    imageBtnText: { color: "#fff", fontWeight: "700" },
    preview: { width: 100, height: 100, borderRadius: radius.lg, marginTop: spacing.sm, alignSelf: "center" },
    modalActions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
    saveBtn: { flex: 1, borderRadius: radius.lg, backgroundColor: colors.primary, padding: spacing.md, alignItems: "center" },
    saveText: { color: "#fff", fontWeight: "700" },
  });
