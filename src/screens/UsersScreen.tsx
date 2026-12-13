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

import { getUsers, toggleUserActive } from "../api/client";
import type { User } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { EmptyState } from "../components/EmptyState";
import { ListPager } from "../components/ListPager";
import { ListSkeleton } from "../components/ListSkeleton";
import { SearchField } from "../components/SearchField";
import { PrimaryButton } from "../components/PrimaryButton";
import { ListActionButton } from "../components/ListActionButton";
import { Badge } from "../components/Badge";
import { Text, TextInput } from "../components/Typography";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { toFaDigits } from "../utils/format";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const ROLE_LABELS: Record<string, string> = {
  customer: "مشتری",
  courier: "پیک",
  admin: "مدیر",
  super_admin: "مدیر ارشد",
};

const AVATAR_GRADIENTS: readonly (readonly [string, string])[] = [
  ["#FF2D6F", "#FF8A3D"],
  ["#22D3EE", "#8B5CF6"],
  ["#FFD43B", "#F59E0B"],
  ["#34D399", "#0891B2"],
];

const FILTERS = [
  { key: "all", label: "همه", icon: "apps-outline" },
  { key: "active", label: "فعال", icon: "checkmark-circle-outline" },
  { key: "inactive", label: "غیرفعال", icon: "pause-circle-outline" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];
const PAGE_SIZE = 20;

export function UsersScreen() {
  const { colors } = useTheme();
  const { user: currentUser } = useAuth();
  const styles = createStyles(colors);
  const navigation = useNavigation<Nav>();

  const isSuperAdmin = currentUser?.role === "super_admin";
  const canManage = (target: User) =>
    isSuperAdmin ||
    target.id === currentUser?.id ||
    !target.role ||
    target.role === "customer" ||
    target.role === "courier";

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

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
      const res: any = await getUsers(targetPage, PAGE_SIZE, q);
      setUsers(res?.data ?? []);
      setTotalPages(Math.max(1, res?.totalPages ?? 1));
      setTotal(res?.total ?? (res?.data ?? []).length);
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

  const toggle = async (u: User) => {
    setBusyId(u.id);
    try {
      const updated = await toggleUserActive(u.id, !u.isActive);
      setUsers((cur) => cur.map((x) => (x.id === u.id ? { ...x, isActive: updated.isActive } : x)));
    } catch {
      // ignore
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = users.filter((u) => u.isActive).length;

  const visible = users.filter((u) => {
    if (filter === "active" && !u.isActive) return false;
    if (filter === "inactive" && u.isActive) return false;
    return true;
  });

  const goToPage = (next: number) => {
    const target = Math.min(Math.max(1, next), totalPages);
    if (target === page) return;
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
            <Ionicons name="people" size={22} color={colors.primary} />
          </View>
          <View style={styles.heroTopText}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>کاربران</Text>
            </View>
            <Text style={styles.heroHint}>مدیریت کاربران و دسترسی‌ها</Text>
          </View>
        </View>

        <View style={styles.heroNumberRow}>
          <Text style={styles.heroNumber}>{toFaDigits(total)}</Text>
          <Text style={styles.heroUnit}>کاربر</Text>
        </View>

        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: colors.success }]} />
            <Text style={styles.heroStatValue}>{toFaDigits(activeCount)}</Text>
            <Text style={styles.heroStatLabel}>فعال</Text>
          </View>
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: colors.muted }]} />
            <Text style={styles.heroStatValue}>{toFaDigits(users.length - activeCount)}</Text>
            <Text style={styles.heroStatLabel}>غیرفعال</Text>
          </View>
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: colors.secondary }]} />
            <Text style={styles.heroStatValue}>{toFaDigits(visible.length)}</Text>
            <Text style={styles.heroStatLabel}>نمایش</Text>
          </View>
        </View>

        <PrimaryButton label="افزودن کاربر جدید" onPress={() => navigation.navigate("UserCreate")} icon="add-circle" style={styles.ctaWrap} />
      </View>

      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder="جستجوی نام یا شماره…"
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
              <Ionicons name={f.icon as keyof typeof Ionicons.glyphMap} size={14} color={active ? colors.primary : colors.muted} />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.listHead}>
        <Text style={styles.listTitle}>کاربران</Text>
        <Text style={styles.listCount}>
          {visible.length ? `${toFaDigits(visible.length)} مورد` : "۰ مورد"}
        </Text>
      </View>
    </View>
  );

  // TextInput import alias
  // We'll use Text input from Typography below via a component? Need actual TextInput.
  // Fix: import TextInput from components/Typography? It's exported. Use it.
  return (
    <View style={styles.screen}>
      <AdminHeader title="کاربران" subtitle="مدیریت کاربران فروشگاه" icon="people" />

      {loading && users.length === 0 ? (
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
            const name = [item.firstName, item.lastName].filter(Boolean).join(" ") || item.phone || "کاربر";
            const gradient = AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length];
            const busy = busyId === item.id;
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.avatar}>
                    <LinearGradient colors={gradient} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={styles.avatarImage}>
                      <Text style={styles.avatarLetter}>{name.charAt(0)}</Text>
                    </LinearGradient>
                  </View>

                  <View style={styles.cardBody}>
                    <Text style={styles.name} numberOfLines={1}>
                      {name}
                    </Text>
                    <Text style={styles.phone}>{item.phone ?? item.email ?? "—"}</Text>

                    <View style={styles.metaRow}>
                      <View
                        style={[
                          styles.statusPill,
                          { backgroundColor: item.isActive ? colors.successBg : colors.surface2 },
                        ]}
                      >
                        <View
                          style={[styles.statusDot, { backgroundColor: item.isActive ? colors.success : colors.mutedSoft }]}
                        />
                        <Text style={[styles.statusText, { color: item.isActive ? colors.success : colors.muted }]}>
                          {item.isActive ? "فعال" : "غیرفعال"}
                        </Text>
                      </View>
                      {item.role ? (
                        <View style={styles.metaChip}>
                          <Ionicons name="shield-outline" size={11} color={colors.secondary} />
                          <Text style={styles.metaText}>
                            {ROLE_LABELS[item.role] ?? item.role}
                          </Text>
                        </View>
                      ) : null}
                      {item.store?.name ? (
                        <View style={styles.metaChip}>
                          <Ionicons name="storefront-outline" size={11} color={colors.primary} />
                          <Text style={styles.metaText}>{item.store.name}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>

                <View style={styles.actions}>
                  <ListActionButton icon="eye-outline" label="جزئیات" tone="info" onPress={() => navigation.navigate("UserDetail", { id: item.id })} />
                  {canManage(item) ? (
                    <>
                      <ListActionButton icon="create-outline" label="ویرایش" tone="secondary" onPress={() => navigation.navigate("UserEdit", { id: item.id })} />
                      <ListActionButton icon={item.isActive ? "ban" : "checkmark"} label={item.isActive ? "غیرفعال" : "فعال"} tone={item.isActive ? "danger" : "success"} onPress={() => toggle(item)} loading={busy} disabled={busy} />
                    </>
                  ) : (
                    <View style={styles.lockedChip}>
                      <Ionicons name="lock-closed-outline" size={12} color={colors.muted} />
                      <Text style={styles.lockedText}>فقط مدیر ارشد</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={search ? "search" : "people-outline"}
              title={search ? "کاربری با این مشخصات پیدا نشد" : "هنوز کاربری ثبت نشده"}
              text={
                search
                  ? "عبارت جستجو یا فیلتر را تغییر دهید."
                  : "اولین کاربر را بسازید."
              }
            />
          }
        />
      )}
    </View>
  );
}

// Need TextInput import from Typography; add at top instead. We'll replace placeholder usage below? 
// Oops used TextInputPlaceholder undefined. Need fix: import TextInput from components/Typography.
// We'll do a follow-up edit.

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { paddingBottom: 110 },

    hero: { marginHorizontal: spacing.lg, marginTop: spacing.md, borderRadius: radius.xxl, borderWidth: 1, borderColor: colors.border, overflow: "hidden", padding: spacing.lg, ...shadow.card },
    heroGlowPrimary: { position: "absolute", top: -70, right: -50, width: 190, height: 190, borderRadius: 95, backgroundColor: "rgba(255,45,111,0.16)" },
    heroGlowSecondary: { position: "absolute", bottom: -80, left: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: "rgba(34,211,238,0.10)" },
    heroTop: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
    heroIcon: { width: 46, height: 46, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
    heroTopText: { flex: 1 },
    eyebrowRow: { flexDirection: "row-reverse", alignItems: "center", gap: 6 },
    eyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
    eyebrow: { color: colors.primary, fontSize: 11, fontWeight: "800", letterSpacing: 0.6 },
    heroHint: { color: colors.muted, fontSize: 11.5, marginTop: 3 },
    heroNumberRow: { flexDirection: "row-reverse", alignItems: "flex-end", justifyContent: "flex-start", gap: 8, marginTop: spacing.md },
    heroNumber: { fontFamily: "Vazirmatn_900Black", color: colors.fg, fontSize: 40, lineHeight: 46 },
    heroUnit: { color: colors.fgSoft, fontSize: 13, fontWeight: "700", marginBottom: 7 },
    heroStats: { flexDirection: "row-reverse", gap: spacing.sm, marginTop: spacing.md },
    heroStat: { flex: 1, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 5, paddingVertical: 8, borderRadius: radius.md, backgroundColor: colors.heroChipBg, borderWidth: 1, borderColor: colors.heroChipBorder },
    heroStatDot: { width: 5, height: 5, borderRadius: 3 },
    heroStatValue: { color: colors.fg, fontSize: 12.5, fontWeight: "800" },
    heroStatLabel: { color: colors.muted, fontSize: 10.5, fontWeight: "600" },
    ctaWrap: { marginTop: spacing.lg, borderRadius: radius.xl, overflow: "hidden" },

    filters: { flexDirection: "row-reverse", flexWrap: "wrap", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: 4 },
    chip: { flexDirection: "row-reverse", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
    chipActive: { backgroundColor: colors.primarySoft, borderColor: "rgba(255,45,111,0.4)" },
    chipText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
    chipTextActive: { color: colors.primary },

    listHead: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, marginTop: spacing.lg, marginBottom: spacing.sm },
    listTitle: { color: colors.fg, fontSize: 15, fontWeight: "800" },
    listCount: { color: colors.muted, fontSize: 11, fontWeight: "700" },

    card: { marginHorizontal: spacing.lg, marginBottom: spacing.md, backgroundColor: colors.surface, borderRadius: radius.xxl, borderWidth: 1, borderColor: colors.border, padding: spacing.md, ...shadow.card },
    cardTop: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
    avatar: { width: 56, height: 56, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.surface2 },
    avatarImage: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
    avatarLetter: { color: "rgba(11,11,18,0.85)", fontSize: 24, fontWeight: "900" },
    cardBody: { flex: 1 },
    name: { color: colors.fg, fontSize: 14.5, fontWeight: "800", textAlign: "right" },
    phone: { color: colors.muted, fontSize: 11, marginTop: 2, textAlign: "right" },
    metaRow: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 6, marginTop: 6 },
    statusPill: { flexDirection: "row-reverse", alignItems: "center", gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.full },
    statusDot: { width: 5, height: 5, borderRadius: 3 },
    statusText: { fontSize: 10, fontWeight: "800" },
    metaChip: { flexDirection: "row-reverse", alignItems: "center", gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.md, backgroundColor: colors.surface2, maxWidth: 150 },
    metaText: { color: colors.fgSoft, fontSize: 10, fontWeight: "700" },

    actions: { flexDirection: "row-reverse", gap: spacing.sm, marginTop: spacing.md },
    lockedChip: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: spacing.sm,
      paddingVertical: 8,
      borderRadius: radius.md,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    lockedText: { color: colors.muted, fontSize: 10.5, fontWeight: "700" },
  });
