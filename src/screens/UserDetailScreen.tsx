import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { getUser, getUserAddresses } from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { Text } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const ROLE_LABELS: Record<string, string> = {
  customer: "مشتری",
  courier: "پیک",
  admin: "مدیر",
  super_admin: "مدیر ارشد",
};

export function UserDetailScreen() {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const params = useRoute().params as { id?: string } | undefined;
  const id = params?.id;

  const [user, setUser] = useState<any>(null);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const u = await getUser(id);
        setUser(u);
        const a: any = await getUserAddresses(id);
        setAddresses(Array.isArray(a) ? a : a?.data ?? []);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.screen}>
        <AdminHeader title="جزئیات کاربر" subtitle="در حال بارگذاری" icon="people" showBack />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </View>
    );
  }

  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.phone || "کاربر";

  return (
    <View style={styles.screen}>
      <AdminHeader title="جزئیات کاربر" subtitle={name} icon="people" showBack />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>اطلاعات کاربر</Text>
          <Text style={styles.row} numberOfLines={2}>نام: {name}</Text>
          <Text style={styles.row} numberOfLines={2}>تلفن: {user?.phone ?? "—"}</Text>
          <Text style={styles.row} numberOfLines={2}>ایمیل: {user?.email ?? "—"}</Text>
          <Text style={styles.row} numberOfLines={2}>نقش: {user?.role ? ROLE_LABELS[user.role] ?? user.role : "—"}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>آدرس‌های کاربر</Text>
          {addresses.length === 0 ? (
            <Text style={styles.muted}>آدرسی برای این کاربر ثبت نشده است.</Text>
          ) : (
            addresses.map((a: any) => {
              const lat = a?.latitude != null ? Number(a.latitude) : null;
              const lng = a?.longitude != null ? Number(a.longitude) : null;
              const hasCoords = lat != null && lng != null;
              const mapUrl = hasCoords
                ? `https://staticmap.openstreetmap.de/staticmap.php?center=${lat},${lng}&zoom=14&size=400x200&markers=${lat},${lng},lightred`
                : null;
              return (
                <View key={a.id} style={styles.addressCard}>
                  <Text style={styles.addressTitle} numberOfLines={2}>{a.title || a.recipientName || a.fullName || "آدرس"}</Text>
                  <Text style={styles.addressText} numberOfLines={4}>
                    {[a.province, a.city, a.addressLine || a.address].filter(Boolean).join(" - ")}
                  </Text>
                  {a.phone ? <Text style={styles.addressText} numberOfLines={1}>تلفن: {a.phone}</Text> : null}
                  {a.postalCode ? <Text style={styles.addressText} numberOfLines={1}>کد پستی: {a.postalCode}</Text> : null}
                  {hasCoords ? (
                    <View style={styles.mapWrap}>
                      {Platform.OS === "web" ? (
                      <View style={{ height: 160, overflow: "hidden", borderRadius: radius.lg }}>
                        <iframe
          width="100%"
          height={190}
          style={{ border: 0, borderRadius: radius.lg }}
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01},${lat - 0.01},${lng + 0.01},${lat + 0.01}&layer=mapnik&marker=${lat},${lng}`}
        />
                      </View>
                      ) : null}
                      <Pressable
                        style={styles.mapBtn}
                        onPress={() => Linking.openURL(`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`)}
                      >
                        <Ionicons name="map-outline" size={14} color={colors.primary} />
                        <Text style={styles.mapBtnText}>مشاهده روی نقشه</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Text style={styles.muted}>مختصاتی برای این آدرس ثبت نشده است.</Text>
                  )}
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    content: { padding: spacing.lg, paddingBottom: 120 },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      marginBottom: spacing.md,
      ...shadow.card,
    },
    sectionTitle: { color: colors.fg, fontSize: 15, fontWeight: "800", marginBottom: spacing.sm },
    row: { color: colors.fgSoft, fontSize: 13, marginBottom: 4, textAlign: "right" },
    muted: { color: colors.muted, fontSize: 12, textAlign: "right" },
    addressCard: {
      backgroundColor: colors.surface2,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      marginBottom: spacing.sm,
    },
    addressTitle: { color: colors.fg, fontSize: 13.5, fontWeight: "800", textAlign: "right", flexShrink: 1, minWidth: 0 },
    addressText: { color: colors.muted, fontSize: 12, marginTop: 2, textAlign: "right", flexShrink: 1, minWidth: 0, overflow: "hidden" },
    mapWrap: { marginTop: spacing.sm },
    mapImage: { width: "100%", height: 160, borderRadius: radius.lg },
    coords: { color: colors.muted, fontSize: 11, marginTop: 4, textAlign: "left" },
    mapBtn: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      marginTop: spacing.sm,
      paddingVertical: 8,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    mapBtnText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  });