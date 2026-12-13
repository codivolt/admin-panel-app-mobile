import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

import { getFeaturedProducts } from "../api/client";
import type { FeaturedProduct } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { EmptyState } from "../components/EmptyState";
import { IconBadge } from "../components/IconBadge";
import { ListPager } from "../components/ListPager";
import { ListSkeleton } from "../components/ListSkeleton";
import { Text } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { toFaDigits } from "../utils/format";

const PAGE_SIZE = 10;

export function FeaturedProductsScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [items, setItems] = useState<FeaturedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await getFeaturedProducts();
      const list = Array.isArray((res as any)?.data)
        ? (res as any).data
        : Array.isArray(res)
          ? res
          : [];
      setItems(list);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <View style={styles.screen}>
      <AdminHeader title="محصولات ویژه" subtitle="مدیریت محصولات ویژه" icon="star" />
      {loading ? (
        <ListSkeleton count={5} leading="icon" lines={["58%"]} />
      ) : failed ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="لیست بارگذاری نشد"
          text="اتصال به سرور برقرار نبود. دوباره تلاش کنید."
          actionLabel="تلاش دوباره"
          onAction={load}
        />
      ) : (
        <>
          <FlatList
            data={paged}
            keyExtractor={(item, idx) => item.id ?? String(idx)}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              items.length ? (
                <Text style={styles.count}>{toFaDigits(items.length)} محصول ویژه</Text>
              ) : undefined
            }
            ListEmptyComponent={
              <EmptyState
                icon="star-outline"
                title="هنوز محصول ویژه‌ای انتخاب نشده"
                text="از صفحهٔ محصولات، کالاها را ویژه کنید."
              />
            }
            renderItem={({ item }) => (
              <View style={styles.card}>
                <IconBadge icon="star" tone="accent" size={20} containerSize={44} />
                <View style={styles.cardBody}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.product?.name ?? item.productId ?? "—"}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.mutedSoft} />
              </View>
            )}
            ListFooterComponent={
              pageCount > 1 ? (
                <ListPager
                  page={currentPage}
                  pageCount={pageCount}
                  onChange={(next) =>
                    setPage(Math.min(Math.max(1, next), pageCount))
                  }
                />
              ) : undefined
            }
          />
        </>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { padding: spacing.lg, paddingBottom: spacing.xxl },
    count: {
      color: colors.muted,
      fontSize: 12,
      fontWeight: "700",
      marginBottom: spacing.md,
    },
    card: {
      flexDirection: "row-reverse",
      alignItems: "center",
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      padding: spacing.md,
      marginBottom: spacing.md,
      gap: spacing.md,
      ...shadow.card,
    },
    cardBody: { flex: 1, minWidth: 0 },
    name: { fontSize: 15, fontWeight: "700", color: colors.fg },
  });
