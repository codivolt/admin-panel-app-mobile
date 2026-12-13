import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Switch,
  View,
} from "react-native";

import {
  createReferralTier,
  deleteReferralTier,
  getReferralTiers,
  updateReferralTier,
} from "../api/client";
import type { ReferralTier } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { BottomSheetModal } from "../components/BottomSheetModal";
import { EmptyState } from "../components/EmptyState";
import { IconBadge } from "../components/IconBadge";
import { ListActionButton } from "../components/ListActionButton";
import { ListPager } from "../components/ListPager";
import { ListSkeleton } from "../components/ListSkeleton";
import { PrimaryButton } from "../components/PrimaryButton";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { toFaDigits } from "../utils/format";

const PAGE_SIZE = 8;

const digitsOnly = (value: string) => value.replace(/[^\d]/g, "");

export function ReferralScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [items, setItems] = useState<ReferralTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<ReferralTier | null>(null);
  const [name, setName] = useState("");
  const [minPoints, setMinPoints] = useState("");
  const [reward, setReward] = useState("");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await getReferralTiers();
      setItems(Array.isArray(res) ? res : []);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openNew = () => {
    setEditing(null);
    setName("");
    setMinPoints("");
    setReward("");
    setActive(true);
    setModal(true);
  };

  const openEdit = (tier: ReferralTier) => {
    setEditing(tier);
    setName(tier.name);
    setMinPoints(String(tier.minPoints ?? ""));
    setReward(String(tier.reward ?? ""));
    setActive(tier.isActive ?? true);
    setModal(true);
  };

  const save = async () => {
    if (!name.trim()) {
      toast.error("نام سطح را وارد کنید");
      return;
    }
    setSaving(true);
    try {
      const data = {
        name: name.trim(),
        minPoints: minPoints ? Number(minPoints) : 0,
        reward: reward ? Number(reward) : 0,
        isActive: active,
      };
      if (editing) await updateReferralTier(editing.id, data);
      else await createReferralTier(data);
      setModal(false);
      await load();
    } catch (error) {
      notifyError(error);
    } finally {
      setSaving(false);
    }
  };

  const remove = (tier: ReferralTier) => {
    Alert.alert("حذف سطح", `«${tier.name}» حذف شود؟`, [
      { text: "انصراف", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: async () => {
          setBusyId(tier.id);
          try {
            await deleteReferralTier(tier.id);
            setItems((cur) => cur.filter((x) => x.id !== tier.id));
          } catch (error) {
            notifyError(error);
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  };

  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <View style={styles.screen}>
      <AdminHeader title="معرفی دوستان" subtitle="مدیریت سطوح ارجاع" icon="people" />
      <Pressable
        style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
        onPress={openNew}
        accessibilityRole="button"
        accessibilityLabel="افزودن سطح ارجاع"
      >
        <Ionicons name="add" size={20} color="#0b0b12" />
        <Text style={styles.addText}>افزودن سطح</Text>
      </Pressable>

      {loading ? (
        <ListSkeleton count={4} leading="icon" lines={["48%", "70%"]} />
      ) : failed ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="لیست بارگذاری نشد"
          text="اتصال به سرور برقرار نبود. دوباره تلاش کنید."
          actionLabel="تلاش دوباره"
          onAction={load}
        />
      ) : (
        <FlatList
          data={paged}
          keyExtractor={(item, idx) => item.id ?? String(idx)}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState
              icon="gift-outline"
              title="هنوز سطحی تعریف نشده"
              text="برای شروع، اولین سطح باشگاه مشتریان را بسازید."
              actionLabel="افزودن سطح"
              onAction={openNew}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <IconBadge icon="people" tone="primary" size={20} containerSize={44} />
              <View style={styles.cardBody}>
                <Text style={styles.name} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.sub} numberOfLines={1}>
                  حداقل {toFaDigits(item.minPoints ?? 0)} امتیاز · پاداش{" "}
                  {toFaDigits(item.reward ?? 0)}
                </Text>
              </View>
              <ListActionButton
                icon="create-outline"
                tone="info"
                compact
                onPress={() => openEdit(item)}
              />
              <ListActionButton
                icon="trash-outline"
                tone="danger"
                compact
                loading={busyId === item.id}
                disabled={busyId === item.id}
                onPress={() => remove(item)}
              />
            </View>
          )}
          ListFooterComponent={
            pageCount > 1 ? (
              <ListPager
                page={currentPage}
                pageCount={pageCount}
                onChange={(next) => setPage(Math.min(Math.max(1, next), pageCount))}
              />
            ) : undefined
          }
        />
      )}

      <BottomSheetModal
        visible={modal}
        onClose={() => setModal(false)}
        title={editing ? "ویرایش سطح" : "سطح جدید"}
        subtitle={
          editing
            ? "نام، امتیاز و پاداش سطح را به‌روز کنید"
            : "سطح جدید باشگاه مشتریان را تعریف کنید"
        }
        icon="trophy-outline"
        footer={
          <View style={styles.modalActions}>
            <Pressable
              style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
              onPress={() => setModal(false)}
            >
              <Text style={styles.cancelText}>انصراف</Text>
            </Pressable>
            <PrimaryButton
              label="ذخیره"
              onPress={save}
              loading={saving}
              disabled={saving}
              style={{ flex: 2 }}
            />
          </View>
        }
      >
        <Text style={styles.label}>نام</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="نام سطح"
        />
        <Text style={styles.label}>حداقل امتیاز</Text>
        <TextInput
          style={styles.input}
          value={minPoints}
          onChangeText={(t) => setMinPoints(digitsOnly(t))}
          keyboardType="numeric"
          placeholder="0"
        />
        <Text style={styles.label}>پاداش</Text>
        <TextInput
          style={styles.input}
          value={reward}
          onChangeText={(t) => setReward(digitsOnly(t))}
          keyboardType="numeric"
          placeholder="0"
        />
        <View style={styles.switchRow}>
          <Text style={styles.label}>فعال</Text>
          <Switch value={active} onValueChange={setActive} trackColor={{ true: colors.primary }} />
        </View>
      </BottomSheetModal>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    addBtn: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      borderRadius: radius.lg,
      backgroundColor: colors.primary,
      padding: spacing.md,
      marginHorizontal: spacing.lg,
      marginTop: spacing.lg,
    },
    addText: { color: "#0b0b12", fontWeight: "700" },
    pressed: { opacity: 0.9, transform: [{ scale: 0.99 }] },
    content: { padding: spacing.lg, paddingBottom: spacing.xxl },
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
    sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
    label: { color: colors.muted, fontSize: 12, marginTop: spacing.sm },
    input: {
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      padding: spacing.md,
      color: colors.fg,
    },
    switchRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: spacing.sm,
    },
    modalActions: { flexDirection: "row-reverse", gap: spacing.md },
    cancelBtn: {
      flex: 1,
      minHeight: 44,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
      alignItems: "center",
      justifyContent: "center",
    },
    cancelText: { color: colors.muted, fontWeight: "700" },
  });
