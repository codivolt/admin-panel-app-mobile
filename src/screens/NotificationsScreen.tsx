import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";

import {
  getNotifications,
  markNotificationRead,
  markNotificationsRead,
} from "../api/client";
import type { Notification } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { IconBadge } from "../components/IconBadge";
import { Badge } from "../components/Badge";
import { notifyError, toast } from "../components/Toast";
import { Text } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { toFaDigits } from "../utils/format";
import {
  fullDate,
  isOrderNotification,
  notificationMeta,
  relativeTime,
  shortOrderCode,
} from "../utils/notifications";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type FilterKey = "all" | "unread" | "orders";

export function NotificationsScreen() {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const focusedOnce = useRef(false);

  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const load = async (mode: "initial" | "refresh" | "quiet" = "initial") => {
    if (mode === "refresh") setRefreshing(true);
    else if (mode === "initial") setLoading(true);
    try {
      setItems(await getNotifications());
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

  const unread = useMemo(() => items.filter((item) => !item.read), [items]);
  const orderLinked = useMemo(
    () => items.filter((item) => isOrderNotification(item)),
    [items],
  );

  const visible = useMemo(() => {
    if (filter === "unread") return unread;
    if (filter === "orders") return orderLinked;
    return items;
  }, [filter, items, orderLinked, unread]);

  useEffect(() => {
    setPage(1);
  }, [filter]);

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const markOne = async (notification: Notification) => {
    if (notification.read) return;
    setBusyId(notification.id);
    setItems((current) =>
      current.map((item) =>
        item.id === notification.id ? { ...item, read: true } : item,
      ),
    );
    try {
      await markNotificationRead(notification.id);
    } catch (error) {
      setItems((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, read: false } : item,
        ),
      );
      notifyError(error);
    } finally {
      setBusyId(null);
    }
  };

  const markAll = async () => {
    const ids = unread.map((item) => item.id);
    if (ids.length === 0) return;
    setMarkingAll(true);
    setItems((current) => current.map((item) => ({ ...item, read: true })));
    try {
      await markNotificationsRead(ids);
      toast.success(`${toFaDigits(ids.length)} اعلان خوانده شد`);
    } catch (error) {
      setItems((current) =>
        current.map((item) =>
          ids.includes(item.id) ? { ...item, read: false } : item,
        ),
      );
      notifyError(error);
    } finally {
      setMarkingAll(false);
    }
  };

  const openOrder = (notification: Notification) => {
    if (!notification.orderId) return;
    if (!notification.read) markOne(notification);
    navigation.navigate("OrderDetails", { id: notification.orderId });
  };

  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "همه", count: items.length },
    { key: "unread", label: "خوانده‌نشده", count: unread.length },
    { key: "orders", label: "سفارش‌ها", count: orderLinked.length },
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
            <Ionicons name="notifications" size={22} color={colors.primary} />
          </View>
          <View style={styles.heroTopText}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>رویدادهای فروشگاه</Text>
            </View>
            <Text style={styles.heroHint}>
              اعلان سفارش‌ها، پرداخت‌ها و موجودی؛ هر اعلان سفارش مستقیماً به همان سفارش
              می‌رود
            </Text>
          </View>
        </View>

        <View style={styles.heroNumberRow}>
          <Text style={styles.heroNumber}>{toFaDigits(items.length)}</Text>
          <Text style={styles.heroUnit}>اعلان اخیر</Text>
        </View>

        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: colors.warning }]} />
            <Text style={styles.heroStatValue}>{toFaDigits(unread.length)}</Text>
            <Text style={styles.heroStatLabel}>خوانده‌نشده</Text>
          </View>
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: colors.primary }]} />
            <Text style={styles.heroStatValue}>{toFaDigits(orderLinked.length)}</Text>
            <Text style={styles.heroStatLabel}>مرتبط با سفارش</Text>
          </View>
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: colors.success }]} />
            <Text style={styles.heroStatValue}>
              {toFaDigits(items.length - unread.length)}
            </Text>
            <Text style={styles.heroStatLabel}>خوانده‌شده</Text>
          </View>
        </View>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.filters}>
          {filters.map((item) => {
            const active = filter === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setFilter(item.key)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[styles.filterText, active && styles.filterTextActive]}
                >
                  {item.label}
                </Text>
                <View style={[styles.filterCount, active && styles.filterCountActive]}>
                  <Text
                    style={[
                      styles.filterCountText,
                      active && styles.filterCountTextActive,
                    ]}
                  >
                    {toFaDigits(item.count)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          style={({ pressed }) => [
            styles.refreshBtn,
            pressed && styles.pressed,
          ]}
          onPress={() => load("refresh")}
        >
          <Ionicons name="refresh-outline" size={14} color={colors.muted} />
          <Text style={styles.refreshText}>به‌روزرسانی</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.markAllBtn,
            unread.length === 0 && styles.markAllDisabled,
            pressed && unread.length > 0 && styles.pressed,
          ]}
          onPress={markAll}
          disabled={unread.length === 0 || markingAll}
        >
          {markingAll ? (
            <ActivityIndicator size="small" color={colors.secondary} />
          ) : (
            <Ionicons
              name="checkmark-done"
              size={15}
              color={unread.length === 0 ? colors.mutedSoft : colors.secondary}
            />
          )}
          <Text
            style={[
              styles.markAllText,
              unread.length === 0 && { color: colors.mutedSoft },
            ]}
          >
            خواندن همه
          </Text>
        </Pressable>
      </View>
    </View>
  );

  const emptyTitle =
    filter === "unread"
      ? "همه اعلان‌ها خوانده شده‌اند"
      : filter === "orders"
        ? "اعلان مرتبط با سفارشی وجود ندارد"
        : "اعلانی ثبت نشده است";

  return (
    <View style={styles.screen}>
      <AdminHeader
        title="اعلان‌ها"
        subtitle="رویدادهای فروشگاه"
        icon="notifications"
      />

      {loading && items.length === 0 ? (
        <View style={styles.skeletons}>
          {[0, 1, 2, 3].map((index) => (
            <View key={index} style={styles.skeletonCard}>
              <View style={styles.skeletonRow}>
                <View style={styles.skeletonIcon} />
                <View style={{ flex: 1 }}>
                  <View style={[styles.skeletonLine, { width: "42%" }]} />
                  <View
                    style={[styles.skeletonLine, { width: "78%", marginTop: 9 }]}
                  />
                </View>
              </View>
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
            const meta = notificationMeta(item.type);
            const clickable = isOrderNotification(item);
            const marking = busyId === item.id;
            const accent = meta.badge === "primary" ? colors.primary : colors.secondary;

            return (
              <Pressable
                onPress={clickable ? () => openOrder(item) : undefined}
                style={({ pressed }) => [
                  styles.card,
                  !item.read && styles.cardUnread,
                  pressed && clickable && styles.pressed,
                ]}
              >
                {!item.read ? (
                  <View style={styles.unreadBar} />
                ) : null}

                <View style={styles.cardTop}>
                  <IconBadge icon={meta.icon as any} color={colors.primary} size={19} containerSize={40} />
                  <View style={styles.cardBody}>
                    <View style={styles.chipsRow}>
                      <Badge label={meta.label} color={meta.badge} />
                      {!item.read ? <Badge label="جدید" color="warning" /> : null}
                      {item.orderId ? (
                        <Text style={styles.orderCode}>
                          #{shortOrderCode(item.orderId)}
                        </Text>
                      ) : null}
                      <Text style={styles.time} numberOfLines={1}>
                        {relativeTime(item.createdAt)}
                      </Text>
                    </View>

                    <Text
                      style={[styles.message, !item.read && styles.messageUnread]}
                    >
                      {item.message}
                    </Text>
                    <Text style={styles.fullDate}>{fullDate(item.createdAt)}</Text>

                    {clickable ? (
                      <View style={styles.orderLink}>
                        <Text style={styles.orderLinkText}>مشاهده سفارش</Text>
                        <Ionicons
                          name="arrow-back"
                          size={12}
                          color={colors.primary}
                        />
                      </View>
                    ) : null}
                  </View>

                  {!item.read ? (
                    <Pressable
                      style={styles.readBtn}
                      onPress={() => markOne(item)}
                      disabled={marking}
                      accessibilityLabel="علامت خوانده شده"
                    >
                      {marking ? (
                        <ActivityIndicator size="small" color={colors.success} />
                      ) : (
                        <Ionicons
                          name="checkmark"
                          size={16}
                          color={colors.success}
                        />
                      )}
                    </Pressable>
                  ) : null}
                </View>
              </Pressable>
            );
          }}
          ListFooterComponent={
            pageCount > 1 ? (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, paddingVertical: 10 }}>
                <Pressable style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, opacity: currentPage <= 1 ? 0.4 : 1 }} onPress={() => currentPage > 1 && setPage((p) => Math.max(1, p - 1))} disabled={currentPage <= 1}>
                  <Text style={{ color: colors.fg, fontSize: 12, fontWeight: "700" }}>قبلی</Text>
                </Pressable>
                <Text style={{ color: colors.muted, fontSize: 12, fontWeight: "700" }}>{currentPage} از {pageCount}</Text>
                <Pressable style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, opacity: currentPage >= pageCount ? 0.4 : 1 }} onPress={() => currentPage < pageCount && setPage((p) => Math.min(pageCount, p + 1))} disabled={currentPage >= pageCount}>
                  <Text style={{ color: colors.fg, fontSize: 12, fontWeight: "700" }}>بعدی</Text>
                </Pressable>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <LinearGradient
                colors={["rgba(34,211,238,0.28)", "rgba(5,150,105,0.14)"]}
                style={styles.emptyIcon}
              >
                <Ionicons name="notifications-outline" size={24} color={colors.fg} />
              </LinearGradient>
              <Text style={styles.emptyTitle}>{emptyTitle}</Text>
              <Text style={styles.emptyText}>
                رویدادهای جدید فروشگاه در این بخش نمایش داده می‌شوند.
              </Text>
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
    content: { paddingBottom: 50 },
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
      backgroundColor: "rgba(34,211,238,0.16)",
    },
    heroGlowSecondary: {
      position: "absolute",
      bottom: -80,
      left: -60,
      width: 200,
      height: 200,
      borderRadius: 100,
      backgroundColor: "rgba(5,150,105,0.12)",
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
    eyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.info },
    eyebrow: { color: colors.info, fontSize: 11, fontWeight: "800", letterSpacing: 0.6 },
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
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      paddingVertical: 8,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.heroChipBorder,
    },
    heroStatDot: { width: 5, height: 5, borderRadius: 3 },
    heroStatValue: { color: colors.fg, fontSize: 11.5, fontWeight: "800" },
    heroStatLabel: { color: colors.muted, fontSize: 9.5, fontWeight: "600" },

    toolbar: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
      flexDirection: "row-reverse",
    },
    filters: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 6 },
    filterChip: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      },
    filterChipActive: {
      borderColor: "rgba(255,45,111,0.4)",
    },
    filterText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
    filterTextActive: { color: colors.primary },
    filterCount: {
      minWidth: 20,
      paddingHorizontal: 5,
      paddingVertical: 1,
      borderRadius: radius.sm,
      alignItems: "center",
    },
    filterCountActive: { backgroundColor: "rgba(255,45,111,0.18)" },
    filterCountText: { color: colors.muted, fontSize: 9.5, fontWeight: "800" },
    filterCountTextActive: { color: colors.primary },

    actionsRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      marginTop: spacing.sm,
      marginBottom: spacing.xs,
    },
    refreshBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
    },
    refreshText: { color: colors.muted, fontSize: 10.5, fontWeight: "700" },
    markAllBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: "rgba(34,211,238,0.26)",
    },
    markAllDisabled: { borderColor: colors.border },
    markAllText: { color: colors.secondary, fontSize: 10.5, fontWeight: "800" },

    skeletons: { padding: spacing.lg, gap: spacing.md },
    skeletonCard: {
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
    },
    skeletonRow: { flexDirection: "row-reverse", gap: spacing.sm },
    skeletonIcon: {
      width: 40,
      height: 40,
      borderRadius: radius.lg,
      },
    skeletonLine: { height: 10, borderRadius: 6, backgroundColor: colors.surface2 },

    card: {
      marginHorizontal: spacing.lg,
      marginBottom: spacing.sm,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      overflow: "hidden",
      ...shadow.card,
    },
    cardUnread: { borderColor: "rgba(255,45,111,0.35)" },
    unreadBar: {
      position: "absolute",
      top: 14,
      bottom: 14,
      right: 0,
      width: 3,
      borderRadius: 2,
      },
    cardTop: { flexDirection: "row-reverse", alignItems: "flex-start", gap: 10 },
    iconWrap: {
      width: 40,
      height: 40,
      borderRadius: radius.lg,
      alignItems: "center",
      justifyContent: "center",
    },
    cardBody: { flex: 1 },
    chipsRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 5,
      flexWrap: "wrap",
    },
    orderCode: {
      color: colors.primary,
      fontSize: 9.5,
      fontWeight: "800",
      paddingHorizontal: 5,
      paddingVertical: 2,
      borderRadius: radius.sm,
      overflow: "hidden",
    },
    time: { color: colors.mutedSoft, fontSize: 9.5, fontWeight: "600" },
    message: {
      color: colors.fgSoft,
      fontSize: 12.5,
      lineHeight: 20,
      marginTop: 7,
      textAlign: "right",
    },
    messageUnread: { color: colors.fg, fontWeight: "700" },
    fullDate: { color: colors.mutedSoft, fontSize: 9.5, marginTop: 4, textAlign: "right" },
    orderLink: {
      flexDirection: "row-reverse",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 4,
      marginTop: spacing.sm,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
    },
    orderLinkText: { color: colors.primary, fontSize: 10, fontWeight: "800" },
    readBtn: {
      width: 32,
      height: 32,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
    },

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
  });
