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
  TextInput,
  View,
} from "react-native";

import {
  deleteArticle,
  getArticles,
  type ArticlesQuery,
} from "../api/client";
import type { Article } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { ConfirmDeleteBar } from "../components/ConfirmDeleteBar";
import { EmptyState } from "../components/EmptyState";
import { ListPager } from "../components/ListPager";
import { ListSkeleton } from "../components/ListSkeleton";
import { ListActionButton } from "../components/ListActionButton";
import { Badge } from "../components/Badge";
import { notifyError, toast } from "../components/Toast";
import { Text } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { formatJalaliDate } from "../utils/jalali";
import { toFaDigits } from "../utils/format";
import { resolveImage } from "../api/client";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type StatusFilter = "all" | "published" | "draft";

export function ArticlesScreen() {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [items, setItems] = useState<Article[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const focusedOnce = useRef(false);
  const hasLoadedOnce = useRef(false);

  const load = async (mode: "initial" | "refresh" | "quiet" = "initial") => {
    setFailed(false);
    if (mode === "refresh") setRefreshing(true);
    else if (mode === "initial") setLoading(true);
    try {
      const query: ArticlesQuery = {
        page,
        limit,
        search: search || undefined,
        status: statusFilter === "all" ? undefined : statusFilter,
      };
      const res = await getArticles(query);
      setItems(res.data ?? []);
      setTotal(res.total ?? 0);
      setTotalPages(res.totalPages ?? 1);
      hasLoadedOnce.current = true;
    } catch {
      // the API layer already shows the error as a toast
      if (mode === "initial" && !hasLoadedOnce.current) setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load("initial");
  }, [page, search, statusFilter]);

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

  const publishedCount = useMemo(
    () => items.filter((item) => item.status === "published").length,
    [items],
  );
  const draftCount = items.length - publishedCount;

  const submitSearch = () => {
    setPage(1);
    setSearch(searchInput.trim());
  };

  const remove = async (article: Article) => {
    setBusyId(article.id);
    try {
      await deleteArticle(article.id);
      setItems((current) => current.filter((item) => item.id !== article.id));
      setTotal((current) => Math.max(0, current - 1));
      setConfirmId(null);
      toast.success(`مقاله «${article.title}» حذف شد`);
    } catch (error) {
      notifyError(error);
    } finally {
      setBusyId(null);
    }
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
            <Ionicons name="document-text" size={22} color={colors.primary} />
          </View>
          <View style={styles.heroTopText}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>محتوای سئو</Text>
            </View>
            <Text style={styles.heroHint}>
              مقالات منتشرشده و پیش‌نویس‌های فروشگاه را مدیریت کنید
            </Text>
          </View>
        </View>

        <View style={styles.heroNumberRow}>
          <Text style={styles.heroNumber}>{toFaDigits(total)}</Text>
          <Text style={styles.heroUnit}>مقاله</Text>
        </View>

        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: colors.success }]} />
            <Text style={styles.heroStatValue}>{toFaDigits(publishedCount)}</Text>
            <Text style={styles.heroStatLabel}>منتشرشده</Text>
          </View>
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: colors.mutedSoft }]} />
            <Text style={styles.heroStatValue}>{toFaDigits(draftCount)}</Text>
            <Text style={styles.heroStatLabel}>پیش‌نویس</Text>
          </View>
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: colors.info }]} />
            <Text style={styles.heroStatValue}>{toFaDigits(page)}</Text>
            <Text style={styles.heroStatLabel}>صفحه</Text>
          </View>
        </View>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={16} color={colors.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="جستجوی مقاله…"
            value={searchInput}
            onChangeText={setSearchInput}
            onSubmitEditing={submitSearch}
            returnKeyType="search"
          />
          {searchInput ? (
            <Pressable onPress={() => { setSearchInput(""); setPage(1); setSearch(""); }}>
              <Ionicons name="close-circle" size={16} color={colors.mutedSoft} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
          onPress={() => navigation.navigate("ArticleCreate")}
        >
          <LinearGradient
            colors={[colors.primary, "#FF8A3D"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.addBtnInner}
          >
            <Ionicons name="add" size={16} color="#0b0b12" />
            <Text style={styles.addBtnText}>مقالهٔ جدید</Text>
          </LinearGradient>
        </Pressable>
      </View>

      <View style={styles.filters}>
        {(
          [
            { key: "all", label: "همه" },
            { key: "published", label: "منتشرشده" },
            { key: "draft", label: "پیش‌نویس" },
          ] as { key: StatusFilter; label: string }[]
        ).map((item) => {
          const active = statusFilter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => {
                setStatusFilter(item.key);
                setPage(1);
              }}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <AdminHeader
        title="مقالات"
        subtitle="مدیریت محتوای سئو"
        icon="document-text"
      />

      {loading && items.length === 0 ? (
        <ListSkeleton
          count={3}
          leading="thumb"
          lines={["52%", "34%"]}
        />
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
          renderItem={({ item }) => {
            const cover = resolveImage(item.coverImage);
            const confirming = confirmId === item.id;
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  {cover ? (
                    <Image source={{ uri: cover }} style={styles.thumb} />
                  ) : (
                    <View style={styles.thumbPlaceholder}>
                      <Text style={styles.thumbLetter}>
                        {item.title?.charAt(0) ?? "؟"}
                      </Text>
                    </View>
                  )}
                  <View style={styles.cardBody}>
                    <Text style={styles.title} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <View style={styles.metaRow}>
                      <Badge
                        label={
                          item.status === "published" ? "منتشرشده" : "پیش‌نویس"
                        }
                        color={item.status === "published" ? "success" : "muted"}
                      />
                      {item.slug ? (
                        <Text style={styles.slug} numberOfLines={1}>
                          {item.slug}
                        </Text>
                      ) : null}
                    </View>
                    {item.createdAt ? (
                      <Text style={styles.date}>
                        {formatJalaliDate(item.createdAt)}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {confirming ? (
                  <ConfirmDeleteBar
                    message={`«${item.title}» حذف شود؟`}
                    onCancel={() => setConfirmId(null)}
                    onConfirm={() => remove(item)}
                    busy={busyId === item.id}
                  />
                ) : (
                  <View style={styles.actions}>
                    <ListActionButton icon="create-outline" label="ویرایش" tone="secondary" onPress={() => navigation.navigate("ArticleEdit", { id: item.id })} />
                    <ListActionButton icon="trash-outline" label="حذف" tone="danger" onPress={() => setConfirmId(item.id)} />
                  </View>
                )}
              </View>
            );
          }}
          ListFooterComponent={
            <ListPager
              page={page}
              pageCount={totalPages}
              onChange={setPage}
              showChevrons
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="document-text-outline"
              gradient={["rgba(139,92,246,0.28)", "rgba(34,211,238,0.14)"]}
              title="هیچ مقاله‌ای یافت نشد"
              text="مقالهٔ جدید بسازید تا محتوای سئوی سایت تکمیل شود."
              actionLabel="افزودن مقاله"
              onAction={() => navigation.navigate("ArticleCreate")}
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
    content: { paddingBottom: 30 },
    pressed: { opacity: 0.88, transform: [{ scale: 0.995 }] },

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
      backgroundColor: "rgba(139,92,246,0.18)",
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
    eyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.violet },
    eyebrow: { color: colors.violet, fontSize: 11, fontWeight: "800", letterSpacing: 0.6 },
    heroHint: { color: colors.muted, fontSize: 11.5, marginTop: 3, textAlign: "right" },
    heroNumberRow: {
      flexDirection: "row-reverse",
      alignItems: "flex-end",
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
      flexDirection: "row-reverse",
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
      marginBottom: spacing.sm,
    },
    searchWrap: {
      flex: 1,
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 8,
      minHeight: 42,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 10,
    },
    searchInput: { flex: 1, paddingVertical: 0, fontSize: 12.5, textAlign: "right", writingDirection: "rtl" },
    addBtn: { borderRadius: radius.lg, overflow: "hidden", ...shadow.tint },
    addBtnInner: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    addBtnText: { color: "#0b0b12", fontSize: 11.5, fontWeight: "900" },

    filters: {
      flexDirection: "row-reverse",
      gap: 6,
      paddingHorizontal: spacing.lg,
      marginBottom: spacing.sm,
    },
    filterChip: {
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    filterChipActive: {
      backgroundColor: colors.primarySoft,
      borderColor: "rgba(255,45,111,0.4)",
    },
    filterText: { color: colors.muted, fontSize: 10.5, fontWeight: "700" },
    filterTextActive: { color: colors.primary },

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
    cardTop: { flexDirection: "row-reverse", alignItems: "flex-start", gap: 10 },
    thumb: { width: 62, height: 46, borderRadius: radius.md, backgroundColor: colors.surface2 },
    thumbPlaceholder: {
      width: 62,
      height: 46,
      borderRadius: radius.md,
      backgroundColor: colors.surface2,
      alignItems: "center",
      justifyContent: "center",
    },
    thumbLetter: { color: colors.muted, fontSize: 16, fontWeight: "800" },
    cardBody: { flex: 1 },
    title: { color: colors.fg, fontSize: 13, fontWeight: "800", textAlign: "right" },
    metaRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 6,
      marginTop: 6,
      flexWrap: "wrap",
    },
    slug: {
      color: colors.mutedSoft,
      fontSize: 9.5,
      fontWeight: "600",
      backgroundColor: colors.surface2,
      paddingHorizontal: 5,
      paddingVertical: 2,
      borderRadius: radius.sm,
      overflow: "hidden",
    },
    date: { color: colors.mutedSoft, fontSize: 9.5, marginTop: 4, textAlign: "right" },

    actions: { flexDirection: "row-reverse", gap: spacing.sm, marginTop: spacing.md },
  });
