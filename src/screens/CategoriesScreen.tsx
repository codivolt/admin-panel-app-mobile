import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";

import { deleteCategory, getCategories, resolveImage } from "../api/client";
import type { Category } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { ConfirmDeleteBar } from "../components/ConfirmDeleteBar";
import { EmptyState } from "../components/EmptyState";
import { ListPager } from "../components/ListPager";
import { ListSkeleton } from "../components/ListSkeleton";
import { SearchField } from "../components/SearchField";
import { PrimaryButton } from "../components/PrimaryButton";
import { ListActionButton } from "../components/ListActionButton";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { toFaDigits } from "../utils/format";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const AVATAR_GRADIENTS: readonly (readonly [string, string])[] = [
  ["#FF2D6F", "#FF8A3D"],
  ["#22D3EE", "#8B5CF6"],
  ["#FFD43B", "#F59E0B"],
  ["#34D399", "#0891B2"],
  ["#8B5CF6", "#FF2D6F"],
];

const FILTERS = [
  { key: "all", label: "همه", icon: "apps-outline" },
  { key: "active", label: "فعال", icon: "checkmark-circle-outline" },
  { key: "inactive", label: "غیرفعال", icon: "pause-circle-outline" },
  { key: "child", label: "زیرشاخه", icon: "git-branch-outline" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

const PAGE_SIZE = 8;

export function CategoriesScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const navigation = useNavigation<Nav>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const listRef = useRef<FlatList<Category>>(null);
  const listHeadOffset = useRef(0);

  const load = async (q = search, mode: "initial" | "refresh" | "quiet" = "initial") => {
    if (mode === "refresh") setRefreshing(true);
    else if (mode === "initial") setLoading(true);
    try {
      const res = await getCategories(1, 100, q);
      setCategories(res.data);
    } catch {
      // keep the previous list on a failed refresh
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load("", "initial");
  }, []);

  useEffect(() => {
    setPage(1);
    const t = setTimeout(() => load(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  // Refresh after the create/edit wizard closes so new categories show up.
  useEffect(
    () => navigation.addListener("focus", () => load(search, "quiet")),
    [navigation, search],
  );

  const remove = async (id: string) => {
    setBusyId(id);
    try {
      await deleteCategory(id);
      setCategories((cur) => cur.filter((c) => c.id !== id));
      setConfirmId(null);
    } catch {
      // backend blocks delete when the category has children
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = categories.filter((c) => c.isActive).length;
  const childCount = categories.filter((c) => c.parentId).length;

  const nameById = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [categories]);

  const counts: Record<FilterKey, number> = {
    all: categories.length,
    active: activeCount,
    inactive: categories.length - activeCount,
    child: childCount,
  };

  const visible = categories.filter((c) => {
    if (filter === "active" && !c.isActive) return false;
    if (filter === "inactive" && c.isActive) return false;
    if (filter === "child" && !c.parentId) return false;
    return true;
  });

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageEnd = Math.min(pageStart + PAGE_SIZE, visible.length);
  const paged = visible.slice(pageStart, pageEnd);

  const goToPage = (next: number) => {
    const target = Math.min(Math.max(1, next), pageCount);
    if (target === currentPage) return;
    setPage(target);
    setConfirmId(null);
    listRef.current?.scrollToOffset({
      offset: Math.max(0, listHeadOffset.current - spacing.sm),
      animated: true,
    });
  };

  const heroStats = [
    { label: "فعال", value: activeCount, color: colors.success },
    { label: "غیرفعال", value: categories.length - activeCount, color: colors.muted },
    { label: "زیرمجموعه", value: childCount, color: colors.secondary },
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
        <LinearGradient
          colors={[colors.primary, colors.accent]}
          start={{ x: 1, y: 0 }}
          end={{ x: 0, y: 0 }}
          style={styles.heroRim}
        />

        <View style={styles.heroTop}>
          <LinearGradient
            colors={[colors.primary, colors.primary600]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroIcon}
          >
            <Ionicons name="folder-open" size={22} color="#fff" />
          </LinearGradient>
          <View style={styles.heroTopText}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>ساختار فروشگاه</Text>
            </View>
            <Text style={styles.heroHint}>دسته‌ها و زیرمجموعه‌ها را یک‌جا مدیریت کنید</Text>
          </View>
        </View>

        <View style={styles.heroNumberRow}>
          <Text style={styles.heroNumber}>{toFaDigits(categories.length)}</Text>
          <Text style={styles.heroUnit}>دسته‌بندی</Text>
        </View>

        <View style={styles.heroStats}>
          {heroStats.map((s) => (
            <View key={s.label} style={styles.heroStat}>
              <View style={[styles.heroStatDot, { backgroundColor: s.color }]} />
              <Text style={styles.heroStatValue}>{toFaDigits(s.value)}</Text>
              <Text style={styles.heroStatLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        <PrimaryButton label="افزودن دسته‌بندی جدید" onPress={() => navigation.navigate("CategoryCreate")} icon="add-circle" style={styles.ctaWrap} />
      </View>

      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder="جستجوی نام یا نامک دسته…"
      />

      <View style={styles.filters}>
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => {
                setFilter(f.key);
                setPage(1);
              }}
              style={({ pressed }) => [
                styles.chip,
                active && styles.chipActive,
                pressed && styles.chipPressed,
              ]}
            >
              <Ionicons
                name={f.icon as keyof typeof Ionicons.glyphMap}
                size={14}
                color={active ? "#fff" : colors.muted}
              />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
              <View style={[styles.chipCount, active && styles.chipCountActive]}>
                <Text style={[styles.chipCountText, active && styles.chipCountTextActive]}>
                  {toFaDigits(counts[f.key])}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View
        style={styles.listHead}
        onLayout={(event) => {
          listHeadOffset.current = event.nativeEvent.layout.y;
        }}
      >
        <View style={styles.listHeadMain}>
          <View style={styles.listHeadIcon}>
            <Ionicons name="layers" size={15} color={colors.primary} />
          </View>
          <View style={styles.listHeadText}>
            <Text display style={styles.listTitle}>
              دسته‌بندی‌ها
            </Text>
            <Text style={styles.listHint}>مدیریت دسته‌ها و زیرشاخه‌ها</Text>
          </View>
        </View>
        <Text style={styles.listCount}>
          {visible.length
            ? `${toFaDigits(pageStart + 1)}–${toFaDigits(pageEnd)} از ${toFaDigits(visible.length)}`
            : "۰ مورد"}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <AdminHeader
        title="دسته‌بندی‌ها"
        subtitle="مدیریت دسته‌بندی‌های فروشگاه"
        icon="folder"
      />

      {loading && categories.length === 0 ? (
        <ListSkeleton count={4} leading="avatar" />
      ) : (
        <FlatList
          ref={listRef}
          data={paged}
          keyExtractor={(i) => i.id}
          ListHeaderComponent={header}
          ListFooterComponent={
            <ListPager
              variant="rich"
              page={currentPage}
              pageCount={pageCount}
              onChange={goToPage}
              infoText={`${toFaDigits(visible.length ? pageStart + 1 : 0)}–${toFaDigits(pageEnd)} از ${toFaDigits(visible.length)} دسته`}
            />
          }
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(search, "refresh")}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item, index }) => {
            const img = resolveImage(item.imageUrl);
            const gradient = AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length];
            const parentName = item.parentId ? nameById[item.parentId] : null;
            const children = item.children?.length ?? 0;
            const confirming = confirmId === item.id;
            const busy = busyId === item.id;

            return (
              <View style={styles.card}>
                <LinearGradient
                  colors={gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={styles.cardAccent}
                />
                <View style={styles.cardTop}>
                  <LinearGradient
                    colors={gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.avatarRing}
                  >
                    <View style={styles.avatar}>
                      {img ? (
                        <Image source={{ uri: img }} style={styles.avatarImage} resizeMode="cover" />
                      ) : (
                        <Ionicons name="folder" size={24} color={gradient[0]} />
                      )}
                    </View>
                  </LinearGradient>

                  <View style={styles.cardBody}>
                    <View style={styles.nameRow}>
                      <Text style={styles.name} numberOfLines={1}>
                        {item.name}
                      </Text>
                    </View>

                    <View style={styles.slugRow}>
                      <Text style={styles.slug} numberOfLines={1}>
                        {item.slug}
                      </Text>
                    </View>

                    <View style={styles.metaRow}>
                      <View
                        style={[
                          styles.statusPill,
                          {
                            backgroundColor: item.isActive ? colors.successBg : colors.surface2,
                            borderColor: item.isActive
                              ? "rgba(34,197,94,0.28)"
                              : colors.border,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: item.isActive ? colors.success : colors.mutedSoft },
                          ]}
                        />
                        <Text
                          style={[
                            styles.statusText,
                            { color: item.isActive ? colors.success : colors.muted },
                          ]}
                        >
                          {item.isActive ? "فعال" : "غیرفعال"}
                        </Text>
                      </View>
                      {parentName ? (
                        <View style={styles.metaChip}>
                          <Ionicons name="git-branch-outline" size={11} color={colors.secondary} />
                          <Text style={styles.metaText} numberOfLines={1}>
                            {parentName}
                          </Text>
                        </View>
                      ) : null}
                      {children > 0 ? (
                        <View style={styles.metaChip}>
                          <Ionicons name="albums-outline" size={11} color={colors.accent} />
                          <Text style={styles.metaText}>{toFaDigits(children)} زیرشاخه</Text>
                        </View>
                      ) : null}
                      {!parentName && children === 0 ? (
                        <View style={styles.metaChip}>
                          <Ionicons name="layers-outline" size={11} color={colors.mutedSoft} />
                          <Text style={styles.metaText}>دسته اصلی</Text>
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
                    <ListActionButton icon="create-outline" label="ویرایش" tone="primary" onPress={() => navigation.navigate("CategoryEdit", { id: item.id })} />
                    <ListActionButton icon="options-outline" label="ویژگی‌ها" tone="secondary" onPress={() => navigation.navigate("CategoryAttributes", { categoryId: item.id, categoryName: item.name })} />
                    <ListActionButton icon="trash-outline" label="حذف" tone="danger" onPress={() => setConfirmId(item.id)} />
                  </View>
                )}
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={search ? "search" : "folder-open-outline"}
              title={
                search
                  ? "دسته‌ای با این مشخصات پیدا نشد"
                  : "هنوز دسته‌بندی‌ای ساخته نشده"
              }
              text={
                search
                  ? "عبارت جستجو یا فیلتر را تغییر دهید."
                  : "اولین دسته‌بندی فروشگاه را بسازید و ویژگی‌هایش را تعریف کنید."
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
  heroRim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    opacity: 0.9,
  },
  heroTop: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.tint,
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
    fontSize: 40,
    lineHeight: 46,
  },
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
  ctaWrap: { marginTop: spacing.lg, borderRadius: radius.xl, overflow: "hidden" },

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
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipPressed: { opacity: 0.82 },
  chipText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  chipTextActive: { color: "#fff" },
  chipCount: {
    minWidth: 18,
    alignItems: "center",
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: radius.full,
    backgroundColor: colors.surface2,
  },
  chipCountActive: { backgroundColor: "rgba(255,255,255,0.24)" },
  chipCountText: { color: colors.mutedSoft, fontSize: 10, fontWeight: "800" },
  chipCountTextActive: { color: "#fff" },

  listHead: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  listHeadMain: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.sm },
  listHeadIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: "rgba(255,45,111,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  listHeadText: { flex: 1 },
  listTitle: { color: colors.fg, fontSize: 17 },
  listHint: { color: colors.muted, fontSize: 11, marginTop: 1 },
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
  cardAccent: {
    position: "absolute",
    right: 0,
    top: 18,
    bottom: 18,
    width: 3,
    borderRadius: radius.full,
  },
  cardTop: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
  avatarRing: {
    width: 58,
    height: 58,
    borderRadius: 20,
    padding: 2,
  },
  avatar: {
    flex: 1,
    alignSelf: "stretch",
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: colors.surface2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: { flex: 1 },
  nameRow: { flexDirection: "row-reverse", alignItems: "center", gap: 8 },
  name: {
    flex: 1,
    color: colors.fg,
    fontSize: 14.5,
    fontWeight: "800",
    textAlign: "right",
  },
  statusPill: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  statusDot: { width: 5, height: 5, borderRadius: 3 },
  statusText: { fontSize: 10, fontWeight: "800" },
  slugRow: { marginTop: 4 },
  slug: {
    color: colors.muted,
    fontSize: 10.5,
    fontWeight: "600",
    letterSpacing: 0.2,
    textAlign: "right",
  },
  metaRow: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  metaChip: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.md,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 150,
  },
  metaText: { color: colors.fgSoft, fontSize: 10, fontWeight: "700" },

  actions: { flexDirection: "row-reverse", gap: spacing.sm, marginTop: spacing.md },
});
