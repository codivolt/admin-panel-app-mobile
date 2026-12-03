import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";

import { getFeaturedProducts } from "../api/client";
import type { FeaturedProduct } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { IconBadge } from "../components/IconBadge";
import { Text } from "../components/Typography";
import { colors, radius, shadow, spacing } from "../theme";

export function FeaturedProductsScreen() {
  const [items, setItems] = useState<FeaturedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const load = async () => {
    setLoading(true);
    try { const res = await getFeaturedProducts(); setItems(Array.isArray(res.data) ? res.data : (Array.isArray(res) ? res : [])); } catch {} finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <View style={styles.screen}>
      <AdminHeader title="محصولات ویژه" subtitle="مدیریت محصولات ویژه" icon="star" />
      {loading ? <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View> : (
        <>
        <FlatList data={paged} keyExtractor={(i, idx) => i.id ?? String(idx)} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <IconBadge icon="star" tone="accent" size={20} containerSize={44} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{item.product?.name ?? item.productId ?? "—"}</Text>
              </View>
            </View>
          )}
        />
        {pageCount > 1 ? (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, paddingVertical: 10 }}>
            <Pressable style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, opacity: currentPage <= 1 ? 0.4 : 1 }} onPress={() => currentPage > 1 && setPage((p) => Math.max(1, p - 1))} disabled={currentPage <= 1}>
              <Text style={{ color: colors.fg, fontSize: 12, fontWeight: "700" }}>قبلی</Text>
            </Pressable>
            <Text style={{ color: colors.muted, fontSize: 12, fontWeight: "700" }}>{currentPage} از {pageCount}</Text>
            <Pressable style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, opacity: currentPage >= pageCount ? 0.4 : 1 }} onPress={() => currentPage < pageCount && setPage((p) => Math.min(pageCount, p + 1))} disabled={currentPage >= pageCount}>
              <Text style={{ color: colors.fg, fontSize: 12, fontWeight: "700" }}>بعدی</Text>
            </Pressable>
          </View>
        ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: spacing.lg, paddingBottom: 100 },
  card: { flexDirection: "row", alignItems: "center", borderRadius: radius.xxl, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.md, gap: spacing.md, ...shadow.card },
  iconWrap: { width: 44, height: 44, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 15, fontWeight: "700" },
});