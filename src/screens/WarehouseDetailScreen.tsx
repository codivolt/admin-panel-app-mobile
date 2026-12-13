import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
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
  addWarehouseProducts,
  getProducts,
  getWarehouse,
  getWarehouseProducts,
  removeWarehouseProduct,
  resolveImage,
  updateWarehouseProduct,
  type Warehouse,
  type WarehouseProduct,
} from "../api/client";
import type { Product } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { Badge } from "../components/Badge";
import { BottomSheetModal } from "../components/BottomSheetModal";
import { ConfirmDeleteBar } from "../components/ConfirmDeleteBar";
import { EmptyState } from "../components/EmptyState";
import { ListActionButton } from "../components/ListActionButton";
import { ListPager } from "../components/ListPager";
import { PrimaryButton } from "../components/PrimaryButton";
import { SearchField } from "../components/SearchField";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { formatPrice, toFaDigits } from "../utils/format";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PAGE_SIZE = 8;

export function WarehouseDetailScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  const params = (route.params ?? {}) as { id?: string; name?: string };
  const warehouseId = params.id ?? "";

  const [warehouse, setWarehouse] = useState<Warehouse | null>(null);
  const [items, setItems] = useState<WarehouseProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [productPage, setProductPage] = useState(1);
  const [productOptions, setProductOptions] = useState<Product[]>([]);
  const [productPages, setProductPages] = useState(1);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [adding, setAdding] = useState(false);
  const focusedOnce = useRef(false);

  const load = async (mode: "initial" | "refresh" | "quiet" = "initial") => {
    if (!warehouseId) return;
    if (mode === "refresh") setRefreshing(true);
    else if (mode === "initial") setLoading(true);
    try {
      const [detail, list] = await Promise.all([
        getWarehouse(warehouseId),
        getWarehouseProducts(warehouseId, 1, 100),
      ]);
      setWarehouse(detail);
      setItems(list.data ?? []);
      const next: Record<string, string> = {};
      for (const row of list.data ?? []) {
        next[row.productId] = String(row.quantity);
      }
      setQuantities(next);
    } catch {
      // the API layer already shows the error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void load("initial");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [warehouseId]);

  useEffect(
    () =>
      navigation.addListener("focus", () => {
        if (!focusedOnce.current) {
          focusedOnce.current = true;
          return;
        }
        void load("quiet");
      }),
    [navigation, warehouseId],
  );

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    if (!addOpen) return;
    let cancelled = false;
    setOptionsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await getProducts(productPage, 8, {
          search: productSearch,
        });
        if (cancelled) return;
        setProductOptions(res.data ?? []);
        setProductPages(res.totalPages ?? 1);
      } catch {
        if (!cancelled) {
          setProductOptions([]);
          setProductPages(1);
        }
      } finally {
        if (!cancelled) setOptionsLoading(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [addOpen, productSearch, productPage]);

  const openAdd = () => {
    setProductSearch("");
    setProductPage(1);
    setSelected({});
    setAddOpen(true);
  };

  const toggleProduct = (product: Product) => {
    setSelected((current) => {
      if (current[product.id] !== undefined) {
        const next = { ...current };
        delete next[product.id];
        return next;
      }
      return { ...current, [product.id]: 1 };
    });
  };

  const addSelected = async () => {
    const entries = Object.entries(selected);
    if (entries.length === 0) return;
    setAdding(true);
    try {
      await addWarehouseProducts(
        warehouseId,
        entries.map(([productId, quantity]) => ({ productId, quantity })),
      );
      toast.success("محصولات به انبار اضافه شدند");
      setAddOpen(false);
      setSelected({});
      await load("quiet");
    } catch (error) {
      notifyError(error);
    } finally {
      setAdding(false);
    }
  };

  const saveQuantity = async (item: WarehouseProduct) => {
    const value = Math.max(
      0,
      Number(quantities[item.productId] ?? item.quantity) || 0,
    );
    setSavingId(item.productId);
    try {
      await updateWarehouseProduct(warehouseId, item.productId, value);
      toast.success("تعداد محصول ذخیره شد");
      await load("quiet");
    } catch (error) {
      notifyError(error);
    } finally {
      setSavingId(null);
    }
  };

  const removeItem = async (item: WarehouseProduct) => {
    setBusyId(item.productId);
    try {
      await removeWarehouseProduct(warehouseId, item.productId);
      setConfirmId(null);
      toast.success("محصول از انبار حذف شد");
      await load("quiet");
    } catch (error) {
      notifyError(error);
    } finally {
      setBusyId(null);
    }
  };

  const visible = items.filter((item) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return (
      item.product.name.toLowerCase().includes(term) ||
      (item.product.sku ?? "").toLowerCase().includes(term)
    );
  });
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = visible.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const selectedCount = Object.keys(selected).length;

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
            <Ionicons name="home" size={22} color={colors.primary} />
          </View>
          <View style={styles.heroTopText}>
            <Text style={styles.heroName} numberOfLines={1}>
              {warehouse?.name || params.name || "انبار"}
            </Text>
            <Text style={styles.heroHint} numberOfLines={2}>
              {warehouse?.address || "محصولات و موجودی این انبار را مدیریت کنید"}
            </Text>
          </View>
          <Badge
            label={warehouse?.isActive ? "فعال" : "غیرفعال"}
            color={warehouse?.isActive ? "success" : "muted"}
          />
        </View>

        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <View
              style={[
                styles.heroStatDot,
                { backgroundColor: colors.secondary },
              ]}
            />
            <Text style={styles.heroStatValue}>
              {toFaDigits(warehouse?.productCount ?? 0)}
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
              {toFaDigits(warehouse?.totalQuantity ?? 0)}
            </Text>
            <Text style={styles.heroStatLabel}>موجودی</Text>
          </View>
        </View>

        <View style={styles.heroActions}>
          <PrimaryButton
            label="افزودن محصول"
            onPress={openAdd}
            icon="add-circle"
            style={{ flex: 2 }}
          />
          <Pressable
            onPress={() =>
              navigation.navigate("WarehouseEdit", { id: warehouseId })
            }
            style={({ pressed }) => [
              styles.editButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name="create-outline"
              size={17}
              color={colors.secondary}
            />
            <Text style={styles.editButtonText}>ویرایش</Text>
          </Pressable>
        </View>
      </View>

      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder="جستجوی محصول در این انبار…"
      />

      <View style={styles.listHead}>
        <Text style={styles.listTitle}>محصولات انبار</Text>
        <Text style={styles.listCount}>
          {visible.length ? `${toFaDigits(visible.length)} مورد` : "۰ مورد"}
        </Text>
      </View>
    </View>
  );

  if (loading && !warehouse) {
    return (
      <View style={styles.screen}>
        <AdminHeader
          title="جزئیات انبار"
          subtitle={params.name || "در حال بارگذاری"}
          icon="archive"
          showBack
        />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AdminHeader
        title="جزئیات انبار"
        subtitle={warehouse?.name || params.name || "مدیریت محصولات"}
        icon="archive"
        showBack
      />

      <FlatList
        data={paged}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load("refresh")}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        renderItem={({ item }) => {
          const img = resolveImage(item.product.imageUrl);
          const confirming = confirmId === item.productId;
          const quantity = quantities[item.productId] ?? String(item.quantity);
          const dirty = quantity !== String(item.quantity);
          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.productBlock}>
                  {img ? (
                    <Image
                      source={{ uri: img }}
                      style={styles.image}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Text style={styles.imageLetter}>
                        {item.product.name.charAt(0) || "؟"}
                      </Text>
                    </View>
                  )}
                  <View style={styles.productText}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.product.name}
                    </Text>
                    <Text style={styles.sku} numberOfLines={1}>
                      {item.product.sku || "بدون کد"}
                    </Text>
                  </View>
                </View>
                <Text style={styles.price}>
                  {formatPrice(Number(item.product.price) || 0)}
                </Text>
              </View>

              <View style={styles.chips}>
                <View style={styles.chip}>
                  <Ionicons
                    name="folder-outline"
                    size={11}
                    color={colors.mutedSoft}
                  />
                  <Text style={styles.chipText}>
                    {item.product.category?.name || "بدون دسته"}
                  </Text>
                </View>
                <View style={styles.chip}>
                  <Ionicons
                    name="layers-outline"
                    size={11}
                    color={colors.mutedSoft}
                  />
                  <Text style={styles.chipText}>
                    موجودی کل: {toFaDigits(item.product.stock ?? 0)}
                  </Text>
                </View>
              </View>

              <View style={styles.quantityRow}>
                <Text style={styles.quantityLabel}>تعداد در انبار</Text>
                <View style={styles.quantityControls}>
                  <TextInput
                    style={styles.quantityInput}
                    value={quantity}
                    onChangeText={(value) =>
                      setQuantities((current) => ({
                        ...current,
                        [item.productId]: value.replace(/[^0-9]/g, ""),
                      }))
                    }
                    keyboardType="numeric"
                  />
                  <ListActionButton
                    icon="checkmark"
                    tone="success"
                    accessibilityLabel="ذخیره تعداد"
                    onPress={() => void saveQuantity(item)}
                    disabled={!dirty}
                    loading={savingId === item.productId}
                  />
                </View>
              </View>

              {confirming ? (
                <ConfirmDeleteBar
                  message={`«${item.product.name}» از این انبار حذف شود؟`}
                  onCancel={() => setConfirmId(null)}
                  onConfirm={() => void removeItem(item)}
                  busy={busyId === item.productId}
                />
              ) : (
                <Pressable
                  onPress={() => setConfirmId(item.productId)}
                  style={({ pressed }) => [
                    styles.removeButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name="trash-outline"
                    size={14}
                    color={colors.danger}
                  />
                  <Text style={styles.removeText}>حذف از انبار</Text>
                </Pressable>
              )}
            </View>
          );
        }}
        ListFooterComponent={
          <ListPager
            page={currentPage}
            pageCount={pageCount}
            onChange={setPage}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon={search ? "search" : "cube-outline"}
            title={
              search
                ? "محصولی با این مشخصات پیدا نشد"
                : "هنوز محصولی در این انبار نیست"
            }
            text={
              search
                ? "عبارت جستجو را تغییر دهید."
                : "محصولات را انتخاب کنید و تعداد هر کدام را مشخص کنید."
            }
            actionLabel={search ? "پاک کردن جستجو" : "افزودن محصول"}
            onAction={search ? () => setSearch("") : openAdd}
          />
        }
      />

      <BottomSheetModal
        visible={addOpen}
        onClose={() => {
          setAddOpen(false);
          setSelected({});
        }}
        title="افزودن محصول به انبار"
        subtitle="محصولات را انتخاب کنید و تعداد را وارد کنید"
        icon="cube"
        footer={
          <PrimaryButton
            label={`افزودن ${selectedCount ? `${toFaDigits(selectedCount)} محصول` : ""}`.trim()}
            onPress={() => void addSelected()}
            loading={adding}
            disabled={selectedCount === 0}
            icon="add-circle"
          />
        }
      >
        <SearchField
          value={productSearch}
          onChangeText={(value) => {
            setProductSearch(value);
            setProductPage(1);
          }}
          placeholder="جستجوی نام یا کد محصول…"
          style={{ paddingHorizontal: 0, paddingTop: 0 }}
        />

        {optionsLoading ? (
          <View style={styles.optionsLoading}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : productOptions.length === 0 ? (
          <View style={styles.optionsEmpty}>
            <Ionicons
              name="cube-outline"
              size={24}
              color={colors.mutedSoft}
            />
            <Text style={styles.optionsEmptyText}>محصولی پیدا نشد</Text>
          </View>
        ) : (
          <View style={styles.options}>
            {productOptions.map((product) => {
              const checked = selected[product.id] !== undefined;
              return (
                <View
                  key={product.id}
                  style={[
                    styles.optionRow,
                    checked && styles.optionRowActive,
                  ]}
                >
                  <Pressable
                    onPress={() => toggleProduct(product)}
                    style={styles.optionMain}
                  >
                    <View
                      style={[
                        styles.check,
                        checked && styles.checkActive,
                      ]}
                    >
                      {checked ? (
                        <Ionicons
                          name="checkmark"
                          size={14}
                          color="#0b0b12"
                        />
                      ) : null}
                    </View>
                    <View style={styles.optionText}>
                      <Text style={styles.optionName} numberOfLines={1}>
                        {product.name}
                      </Text>
                      <Text style={styles.optionMeta} numberOfLines={1}>
                        {product.sku || "بدون کد"} ·{" "}
                        {formatPrice(Number(product.price) || 0)}
                      </Text>
                    </View>
                  </Pressable>
                  <TextInput
                    style={styles.optionQuantity}
                    value={String(selected[product.id] ?? 0)}
                    editable={checked}
                    onChangeText={(value) =>
                      setSelected((current) => ({
                        ...current,
                        [product.id]: Math.max(
                          0,
                          Number(value.replace(/[^0-9]/g, "")) || 0,
                        ),
                      }))
                    }
                    keyboardType="numeric"
                  />
                </View>
              );
            })}
          </View>
        )}

        <ListPager
          page={productPage}
          pageCount={productPages}
          onChange={setProductPage}
        />
      </BottomSheetModal>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    content: { paddingBottom: 120 },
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
    heroTop: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
    },
    heroIcon: {
      width: 46,
      height: 46,
      borderRadius: radius.lg,
      alignItems: "center",
      justifyContent: "center",
    },
    heroTopText: { flex: 1 },
    heroName: { color: colors.fg, fontSize: 16, fontWeight: "900" },
    heroHint: {
      color: colors.muted,
      fontSize: 11.5,
      marginTop: 3,
      lineHeight: 17,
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
    heroActions: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      marginTop: spacing.lg,
    },
    editButton: {
      flex: 1,
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingVertical: 13,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.secondarySoft,
      backgroundColor: colors.secondarySoft,
    },
    editButtonText: {
      color: colors.secondary,
      fontSize: 12.5,
      fontWeight: "800",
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
    productBlock: {
      flex: 1,
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 10,
    },
    image: {
      width: 46,
      height: 46,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
    },
    imagePlaceholder: {
      width: 46,
      height: 46,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      alignItems: "center",
      justifyContent: "center",
    },
    imageLetter: { color: colors.muted, fontSize: 16, fontWeight: "900" },
    productText: { flex: 1 },
    name: {
      color: colors.fg,
      fontSize: 13,
      fontWeight: "800",
      textAlign: "right",
    },
    sku: {
      color: colors.mutedSoft,
      fontSize: 10.5,
      fontWeight: "600",
      marginTop: 2,
      textAlign: "left",
      writingDirection: "ltr",
    },
    price: { color: colors.success, fontSize: 11.5, fontWeight: "800" },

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

    quantityRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
      marginTop: spacing.md,
      paddingTop: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    quantityLabel: {
      color: colors.muted,
      fontSize: 11.5,
      fontWeight: "700",
    },
    quantityControls: {
      flex: 1,
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "flex-end",
      gap: 6,
    },
    quantityInput: {
      minWidth: 74,
      maxWidth: 180,
      flexGrow: 1,
      flexShrink: 1,
      height: 38,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      color: colors.fg,
      fontFamily: "Vazirmatn_500Medium",
      fontSize: 12.5,
      textAlign: "center",
    },
    removeButton: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      marginTop: spacing.sm,
      paddingVertical: 7,
      borderRadius: radius.md,
      backgroundColor: colors.dangerBg,
    },
    removeText: { color: colors.danger, fontSize: 11, fontWeight: "800" },

    optionsLoading: { paddingVertical: spacing.xxl, alignItems: "center" },
    optionsEmpty: {
      paddingVertical: spacing.xxl,
      alignItems: "center",
      gap: 8,
    },
    optionsEmptyText: { color: colors.muted, fontSize: 12 },
    options: { gap: spacing.sm, marginTop: spacing.sm },
    optionRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      padding: 10,
    },
    optionRowActive: {
      borderColor: "rgba(255,45,111,0.35)",
      backgroundColor: colors.primarySoft,
    },
    optionMain: {
      flex: 1,
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 8,
    },
    check: {
      width: 22,
      height: 22,
      borderRadius: 7,
      borderWidth: 1.5,
      borderColor: colors.borderStrong,
      alignItems: "center",
      justifyContent: "center",
    },
    checkActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    optionText: { flex: 1 },
    optionName: {
      color: colors.fg,
      fontSize: 12,
      fontWeight: "800",
      textAlign: "right",
    },
    optionMeta: {
      color: colors.muted,
      fontSize: 10.5,
      marginTop: 2,
      textAlign: "right",
    },
    optionQuantity: {
      width: 58,
      height: 34,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      color: colors.fg,
      fontSize: 12,
      textAlign: "center",
    },
  });
