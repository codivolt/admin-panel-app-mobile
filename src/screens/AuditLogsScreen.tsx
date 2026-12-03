import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";

import { getAuditLogs } from "../api/client";
import type { AuditLog } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { IconBadge } from "../components/IconBadge";
import { Text } from "../components/Typography";
import { colors, radius, shadow, spacing } from "../theme";

export function AuditLogsScreen() {
  const [items, setItems] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = async (targetPage = page) => {
    setLoading(true);
    try {
      const res: any = await getAuditLogs(targetPage, 20);
      setItems(res.data ?? []);
      setTotalPages(Math.max(1, res.totalPages ?? 1));
      setPage(targetPage);
    } catch {} finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(1); }, []);

  return (
    <View style={styles.screen}>
      <AdminHeader title="لاگ‌های حسابرسی" subtitle="ثبت فعالیت‌ها" icon="list" />
      {loading ? <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View> : (
        <>
        <FlatList data={items} keyExtractor={(i) => i.id} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <IconBadge icon="list" tone="muted" size={20} containerSize={44} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{item.action}</Text>
                <Text style={styles.sub}>{item.entity ?? "—"} · {item.user ? `${item.user.firstName ?? ""} ${item.user.lastName ?? ""}`.trim() : "سیستم"}</Text>
              </View>
            </View>
          )}
        />
        {totalPages > 1 ? (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, paddingVertical: 10 }}>
            <Pressable style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, opacity: page <= 1 ? 0.4 : 1 }} onPress={() => page > 1 && load(page - 1)} disabled={page <= 1}>
              <Text style={{ color: colors.fg, fontSize: 12, fontWeight: "700" }}>قبلی</Text>
            </Pressable>
            <Text style={{ color: colors.muted, fontSize: 12, fontWeight: "700" }}>{page} از {totalPages}</Text>
            <Pressable style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, opacity: page >= totalPages ? 0.4 : 1 }} onPress={() => page < totalPages && load(page + 1)} disabled={page >= totalPages}>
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
  sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
});