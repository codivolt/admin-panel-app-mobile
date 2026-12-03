import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Switch, TextInput, View } from "react-native";

import { createReferralTier, deleteReferralTier, getReferralTiers, updateReferralTier } from "../api/client";
import type { ReferralTier } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { ListActionButton } from "../components/ListActionButton";
import { IconBadge } from "../components/IconBadge";
import { Text } from "../components/Typography";
import { colors, radius, shadow, spacing } from "../theme";

export function ReferralScreen() {
  const [items, setItems] = useState<ReferralTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<ReferralTier | null>(null);
  const [name, setName] = useState("");
  const [minPoints, setMinPoints] = useState("");
  const [reward, setReward] = useState("");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try { const res = await getReferralTiers(); setItems(Array.isArray(res) ? res : []); } catch {} finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openNew = () => { setEditing(null); setName(""); setMinPoints(""); setReward(""); setActive(true); setModal(true); };
  const openEdit = (t: ReferralTier) => { setEditing(t); setName(t.name); setMinPoints(String(t.minPoints ?? "")); setReward(String(t.reward ?? "")); setActive(t.isActive ?? true); setModal(true); };

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const data = { name: name.trim(), minPoints: minPoints ? Number(minPoints) : 0, reward: reward ? Number(reward) : 0, isActive: active };
      if (editing) await updateReferralTier(editing.id, data); else await createReferralTier(data);
      setModal(false); await load();
    } catch {} finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    setBusyId(id);
    try { await deleteReferralTier(id); setItems((cur) => cur.filter((x) => x.id !== id)); } catch {} finally { setBusyId(null); }
  };

  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <View style={styles.screen}>
      <AdminHeader title="معرفی دوستان" subtitle="مدیریت سطوح ارجاع" icon="people" />
      <Pressable style={styles.addBtn} onPress={openNew}>
        <Ionicons name="add" size={20} color="#fff" />
        <Text style={styles.addText}>افزودن سطح</Text>
      </Pressable>
      {loading ? <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View> : (
        <>
        <FlatList data={paged} keyExtractor={(i, idx) => i.id ?? String(idx)} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <IconBadge icon="people" tone="primary" size={20} containerSize={44} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.sub}>حداقل {item.minPoints ?? 0} امتیاز · پاداش {item.reward ?? 0}</Text>
              </View>
              <ListActionButton icon="create-outline" tone="info" compact onPress={() => openEdit(item)} />
              <ListActionButton icon="trash-outline" tone="danger" compact loading={busyId === item.id} disabled={busyId === item.id} onPress={() => remove(item.id)} />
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

      <Modal visible={modal} transparent animationType="slide" onRequestClose={() => setModal(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.modalTitle}>{editing ? "ویرایش سطح" : "سطح جدید"}</Text>
            <Text style={styles.label}>نام</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="نام سطح" placeholderTextColor={colors.muted} />
            <Text style={styles.label}>حداقل امتیاز</Text>
            <TextInput style={styles.input} value={minPoints} onChangeText={setMinPoints} placeholder="0" placeholderTextColor={colors.muted} keyboardType="numeric" />
            <Text style={styles.label}>پاداش</Text>
            <TextInput style={styles.input} value={reward} onChangeText={setReward} placeholder="0" placeholderTextColor={colors.muted} keyboardType="numeric" />
            <View style={styles.switchRow}>
              <Text style={styles.label}>فعال</Text>
              <Switch value={active} onValueChange={setActive} trackColor={{ true: colors.primary }} />
            </View>
            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setModal(false)}><Text style={styles.cancelText}>انصراف</Text></Pressable>
              <PrimaryButton label="ذخیره" onPress={save} loading={saving} disabled={saving} style={{ flex: 2 }} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  addBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radius.lg, padding: spacing.md, margin: spacing.lg, marginBottom: 0 },
  addText: { color: "#fff", fontWeight: "700" },
  content: { padding: spacing.lg, paddingBottom: 100 },
  card: { flexDirection: "row", alignItems: "center", borderRadius: radius.xxl, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.md, gap: spacing.md, ...shadow.card },
  iconWrap: { width: 44, height: 44, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 15, fontWeight: "700" },
  sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  editBtn: { width: 38, height: 38, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  deleteBtn: { width: 38, height: 38, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  overlay: { flex: 1, justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, padding: spacing.lg, gap: spacing.sm },
  modalTitle: { fontSize: 18, fontWeight: "800", marginBottom: spacing.sm },
  label: { color: colors.muted, fontSize: 12, marginTop: spacing.sm },
  input: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, color: colors.fg, fontFamily: "Vazirmatn_400Regular", textAlign: "right", writingDirection: "rtl" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.sm },
  modalActions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
  cancelBtn: { flex: 1, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, alignItems: "center" },
  cancelText: { color: colors.muted, fontWeight: "700" },
  saveBtn: { flex: 1, borderRadius: radius.lg, padding: spacing.md, alignItems: "center" },
  saveText: { color: "#fff", fontWeight: "700" },
});