import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { getDashboardStats, getProducts, getUsers } from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { StatCard } from "../components/StatCard";
import { Text } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, splashGradient, type ThemeColors } from "../theme";
import { formatPrice, toFaDigits } from "../utils/format";
import { JALALI_MONTHS, todayJalali } from "../utils/jalali";

const STATUS_COLORS: Record<string, string> = {
  "در انتظار": "#FBBF24",
  "در حال پردازش": "#22D3EE",
  "ارسال شده": "#FF2D6F",
  "تحویل شده": "#34D399",
  "لغو شده": "#F87171",
  "ناموفق": "#F87171",
};

const PIE_COLORS = ["#FF2D6F", "#22D3EE", "#FFD43B", "#D61454", "#0891B2", "#F59E0B"];

export function DashboardScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const d = await getDashboardStats();
        setStats(d);
      } catch {} finally {
        setLoading(false);
      }
    })();
  }, []);

  const summary = stats?.summary;
  const salesData: { date: string; revenue: number }[] = (stats?.salesOverTime ?? []).slice(-14);
  const maxRevenue = Math.max(1, ...salesData.map((s) => s.revenue));
  const salesTotal = salesData.reduce((s, x) => s + x.revenue, 0);
  const bestSellers: any[] = (stats?.bestSellingProducts ?? []).slice(0, 5);
  const maxQty = Math.max(1, ...bestSellers.map((p) => p.quantitySold));
  const statusData: { name: string; value: number }[] = stats?.statusBreakdown ?? [];
  const totalStatus = statusData.reduce((s, x) => s + x.value, 0) || 1;

  const cards: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap; color: "primary" | "secondary" | "accent" | "success"; hint: string }[] = [
    { label: "تعداد فروش", value: toFaDigits(summary?.paidOrders ?? 0), icon: "cart-outline", color: "primary", hint: "سفارش‌های پرداخت‌شده" },
    { label: "مبلغ فروش", value: `${formatPrice(summary?.totalRevenue ?? 0)} تومان`, icon: "cash-outline", color: "secondary", hint: "مجموع مبلغ سفارش‌ها" },
    { label: "تعداد سفارش", value: toFaDigits(summary?.totalOrders ?? 0), icon: "receipt-outline", color: "accent", hint: "کل سفارش‌های ثبت‌شده" },
    { label: "میانگین ارزش", value: `${formatPrice(summary?.averageOrderValue ?? 0)} تومان`, icon: "people-outline", color: "success", hint: `${toFaDigits(summary?.uniqueCustomers ?? 0)} مشتری یکتا` },
  ];

  const today = todayJalali();
  const dateLabel = `${toFaDigits(today.jd)} ${JALALI_MONTHS[today.jm - 1]} ${toFaDigits(today.jy)}`;

  const sectionHead = (
    icon: keyof typeof Ionicons.glyphMap,
    title: string,
    hint?: string,
  ) => (
    <View style={styles.sectionHead}>
      <View style={styles.sectionIcon}>
        <Ionicons name={icon} size={15} color={colors.primary} />
      </View>
      <View style={styles.sectionHeadText}>
        <Text display style={styles.sectionTitle}>
          {title}
        </Text>
        {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <AdminHeader
        title="داشبورد"
        subtitle="گزارش فروش و آمار عملکرد فروشگاه"
        icon="grid"
      />
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <LinearGradient
              colors={[colors.heroFrom, colors.heroMid, colors.heroTo]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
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
            <View style={styles.heroRow}>
              <View style={styles.heroTextWrap}>
                <View style={styles.heroKickerRow}>
                  <Ionicons name="sparkles" size={12} color={colors.primary} />
                  <Text style={styles.heroKicker}>خلاصه عملکرد فروشگاه</Text>
                </View>
                <Text display style={styles.heroTitle}>
                  داشبورد مدیریت
                </Text>
                <View style={styles.heroDateRow}>
                  <Ionicons name="calendar-outline" size={12} color={colors.muted} />
                  <Text style={styles.heroDate}>{dateLabel}</Text>
                </View>
              </View>
              <LinearGradient
                colors={[colors.primary, colors.primary600]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroBadge}
              >
                <Ionicons name="grid" size={24} color="#ffffff" />
              </LinearGradient>
            </View>
            <View style={styles.heroChips}>
              <View style={styles.heroChip}>
                <View style={[styles.heroChipDot, { backgroundColor: colors.success }]} />
                <Text style={styles.heroChipText}>
                  {toFaDigits(summary?.paidOrders ?? 0)} فروش موفق
                </Text>
              </View>
              <View style={styles.heroChip}>
                <View style={[styles.heroChipDot, { backgroundColor: colors.accent }]} />
                <Text style={styles.heroChipText}>
                  {toFaDigits(summary?.totalOrders ?? 0)} سفارش
                </Text>
              </View>
              <View style={styles.heroChip}>
                <View style={[styles.heroChipDot, { backgroundColor: colors.secondary }]} />
                <Text style={styles.heroChipText}>
                  {toFaDigits(summary?.uniqueCustomers ?? 0)} مشتری
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.statsGrid}>
            {cards.map((c) => (
              <View key={c.label} style={styles.statCell}>
                <StatCard
                  label={c.label}
                  value={c.value}
                  icon={c.icon}
                  color={c.color}
                  hint={c.hint}
                />
              </View>
            ))}
          </View>

          {sectionHead("trending-up", "روند فروش ۱۴ روز اخیر", `مبلغ فروش روزانه به تومان · جمع دوره: ${formatPrice(salesTotal)} تومان`)}
          <View style={styles.card}>
            {salesData.length > 0 ? (
              <View style={styles.chartLegend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                  <Text style={styles.legendText}>فروش روزانه</Text>
                </View>
                <Text style={styles.legendText}>بیشترین: {formatPrice(maxRevenue)} تومان</Text>
              </View>
            ) : null}
            {salesData.length > 0 ? (
              <View style={styles.barChart}>
                {salesData.map((s, i) => (
                  <View key={i} style={styles.barColumn}>
                    <Text style={styles.barColumnValue} numberOfLines={1}>
                      {s.revenue > 0 ? formatPrice(s.revenue) : ""}
                    </Text>
                    <View style={styles.barColumnTrack}>
                      <LinearGradient
                        colors={[colors.primary, colors.primary600]}
                        start={{ x: 0, y: 1 }}
                        end={{ x: 0, y: 0 }}
                        style={[
                          styles.barColumnFill,
                          { height: `${Math.max(4, (s.revenue / maxRevenue) * 100)}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.barColumnLabel}>{s.date.slice(8)}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.emptyText}>داده‌ای موجود نیست</Text>
            )}
          </View>

          {sectionHead("trophy-outline", "پرفروش‌ترین محصولات", "تعداد فروش هر محصول")}
          <View style={styles.card}>
            {bestSellers.map((p, i) => (
              <View key={i} style={styles.bestRow}>
                <View style={styles.rank}>
                  <Text style={styles.rankText}>{toFaDigits(i + 1)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bestName} numberOfLines={1}>{p.name}</Text>
                  <View style={styles.barTrack}>
                    <LinearGradient
                      colors={[colors.secondary, colors.secondary600]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.barFill, { width: `${Math.max(5, (p.quantitySold / maxQty) * 100)}%` }]}
                    />
                  </View>
                </View>
                <Text style={styles.bestQty}>{toFaDigits(p.quantitySold)} عدد</Text>
              </View>
            ))}
            {bestSellers.length === 0 ? <Text style={styles.emptyText}>فروشی ثبت نشده</Text> : null}
          </View>

          {sectionHead("pie-chart-outline", "وضعیت سفارش‌ها", "درصد هر وضعیت از کل سفارش‌ها")}
          <View style={styles.card}>
            {statusData.map((s, i) => {
              const pct = Math.round((s.value / totalStatus) * 100);
              const col = STATUS_COLORS[s.name] ?? PIE_COLORS[i % PIE_COLORS.length];
              return (
                <View key={i} style={styles.statusRow}>
                  <View style={[styles.dot, { backgroundColor: col }]} />
                  <Text style={styles.statusName}>{s.name}</Text>
                  <View style={styles.statusBar}>
                    <View style={[styles.statusFill, { width: `${pct}%`, backgroundColor: col }]} />
                  </View>
                  <Text style={styles.statusPct}>{toFaDigits(pct)}٪ ({toFaDigits(s.value)})</Text>
                </View>
              );
            })}
            {statusData.length === 0 ? <Text style={styles.emptyText}>سفارشی موجود نیست</Text> : null}
          </View>

          {sectionHead("list-outline", "جدول محصولات پرفروش")}
          <View style={styles.card}>
            <View style={styles.tableHead}>
              <Text style={[styles.tableCell, styles.tableHeadText]}>محصول</Text>
              <Text style={[styles.tableCell, styles.tableHeadText]}>تعداد</Text>
              <Text style={[styles.tableCell, styles.tableHeadText]}>مبلغ فروش</Text>
            </View>
            {(stats?.bestSellingProducts ?? []).map((p: any, i: number) => (
              <View key={i} style={styles.tableRow}>
                <Text style={[styles.tableCell, styles.tableName]} numberOfLines={1}>{p.name}</Text>
                <Text style={[styles.tableCell, styles.tableCenter]}>{toFaDigits(p.quantitySold)}</Text>
                <Text style={[styles.tableCell, styles.tableCenter]}>{formatPrice(p.revenue)} تومان</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: spacing.lg, paddingBottom: 100 },
    hero: {
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      overflow: "hidden",
      ...shadow.card,
    },
    heroGlowPrimary: {
      position: "absolute",
      top: -50,
      left: -30,
      width: 150,
      height: 150,
      borderRadius: 75,
      backgroundColor: colors.primarySoft,
    },
    heroGlowSecondary: {
      position: "absolute",
      bottom: -70,
      right: -40,
      width: 170,
      height: 170,
      borderRadius: 85,
      backgroundColor: colors.secondarySoft,
    },
    heroRim: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 2,
      opacity: 0.9,
    },
    heroRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.md,
    },
    heroTextWrap: { flex: 1 },
    heroKickerRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 4,
    },
    heroKicker: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 0.4,
    },
    heroTitle: { fontSize: 26, lineHeight: 32, marginTop: 2 },
    heroDateRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 5,
      marginTop: 4,
    },
    heroDate: { color: colors.muted, fontSize: 12, fontWeight: "600" },
    heroBadge: {
      width: 56,
      height: 56,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      ...shadow.tint,
    },
    heroChips: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: 6,
      marginTop: spacing.lg,
    },
    heroChip: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.heroChipBg,
      borderRadius: radius.full,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderWidth: 1,
      borderColor: colors.heroChipBorder,
    },
    heroChipDot: { width: 6, height: 6, borderRadius: 3 },
    heroChipText: { color: colors.fgSoft, fontSize: 10.5, fontWeight: "700" },
    statsGrid: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: spacing.md,
      marginTop: spacing.lg,
    },
    statCell: { width: "47.5%", flexGrow: 1 },
    sectionHead: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      marginTop: spacing.xl,
      marginBottom: spacing.md,
    },
    sectionIcon: {
      width: 32,
      height: 32,
      borderRadius: radius.lg,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: "rgba(255,45,111,0.22)",
      alignItems: "center",
      justifyContent: "center",
    },
    sectionHeadText: { flex: 1 },
    sectionTitle: { fontSize: 17 },
    sectionHint: {
      color: colors.muted,
      fontSize: 11.5,
      marginTop: 2,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      ...shadow.card,
    },
    barTrack: {
      flex: 1,
      height: 10,
      backgroundColor: colors.surface2,
      borderRadius: 5,
      overflow: "hidden",
    },
    barFill: { height: "100%", borderRadius: 5 },
    bestRow: { flexDirection: "row", alignItems: "center", marginBottom: 12, gap: 10 },
    rank: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: colors.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    rankText: { color: colors.primary, fontSize: 12, fontWeight: "900" },
    bestName: { color: colors.fgSoft, fontSize: 12, fontWeight: "600", marginBottom: 5 },
    bestQty: { color: colors.primary, fontSize: 14, fontWeight: "800", width: 32, textAlign: "center" },
    statusRow: { flexDirection: "row", alignItems: "center", marginBottom: 12, gap: 8 },
    dot: { width: 10, height: 10, borderRadius: 5 },
    statusName: { color: colors.fgSoft, fontSize: 12, width: 100 },
    statusBar: { flex: 1, height: 8, backgroundColor: colors.surface2, borderRadius: 4, overflow: "hidden" },
    statusFill: { height: "100%", borderRadius: 4 },
    statusPct: { color: colors.muted, fontSize: 10, width: 58, textAlign: "center" },
    tableHead: { flexDirection: "row", paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
    tableRow: { flexDirection: "row", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
    tableCell: { flex: 1, fontSize: 12 },
    tableHeadText: { color: colors.muted, fontWeight: "700" },
    tableName: { color: colors.fg, fontWeight: "700" },
    tableCenter: { color: colors.fgSoft, textAlign: "center", fontWeight: "600" },
    emptyText: { color: colors.muted, fontSize: 12, textAlign: "center", paddingVertical: spacing.md },
    barChart: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", height: 190, gap: 4, paddingTop: spacing.sm },
    barColumn: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 4 },
    barColumnTrack: { width: "100%", height: 130, backgroundColor: colors.surface2, borderRadius: radius.md, overflow: "hidden", justifyContent: "flex-end" },
    barColumnFill: { width: "100%", borderRadius: radius.md },
    barColumnValue: { color: colors.fgSoft, fontSize: 8, fontWeight: "700", textAlign: "center" },
    barColumnLabel: { color: colors.muted, fontSize: 9, fontWeight: "600" },
    chartLegend: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.md },
    legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
    legendDot: { width: 10, height: 10, borderRadius: 5 },
    legendText: { color: colors.muted, fontSize: 11, fontWeight: "600" },
  });