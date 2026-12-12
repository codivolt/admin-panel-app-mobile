import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { AdminHeader } from "../components/AdminHeader";
import { EmptyState } from "../components/EmptyState";
import { PrimaryButton } from "../components/PrimaryButton";
import { ToggleRow } from "../components/ToggleRow";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useStore } from "../context/StoreContext";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

export function StoresScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const navigation = useNavigation<any>();
  const {
    stores,
    selectedStore,
    loading,
    isSuperAdmin,
    selectStore,
    refreshStores,
    createStore,
  } = useStore();

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const submit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("نام مغازه را وارد کنید");
      return;
    }
    setSaving(true);
    try {
      await createStore({
        name: trimmed,
        code: code.trim() || undefined,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        isActive,
      });
      toast.success("مغازه ساخته شد");
      setName("");
      setCode("");
      setPhone("");
      setAddress("");
      setIsActive(true);
      setShowForm(false);
      await refreshStores();
    } catch (error) {
      notifyError(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AdminHeader title="مغازه‌ها" subtitle="انتخاب و مدیریت مغازه‌ها" icon="storefront" showBack />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.primary} size="large" />
            </View>
          ) : stores.length === 0 ? (
            <EmptyState
              icon="storefront-outline"
              title="هنوز مغازه‌ای ثبت نشده"
              text="اولین مغازه را بسازید."
            />
          ) : (
            stores.map((store) => {
              const selected = selectedStore?.id === store.id;
              return (
                <Pressable
                  key={store.id}
                  onPress={() => void selectStore(store)}
                  style={[styles.card, selected && styles.cardSelected]}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.icon}>
                      <Ionicons name="storefront" size={20} color={colors.primary} />
                    </View>
                    <View style={styles.body}>
                      <Text style={styles.name}>{store.name}</Text>
                      {store.code ? <Text style={styles.meta}>{store.code}</Text> : null}
                      {store.address ? <Text style={styles.meta}>{store.address}</Text> : null}
                    </View>
                    <View style={[styles.badge, { backgroundColor: store.isActive ? colors.successBg : colors.surface2 }]}>
                      <Text style={[styles.badgeText, { color: store.isActive ? colors.success : colors.muted }]}>
                        {store.isActive ? "فعال" : "غیرفعال"}
                      </Text>
                    </View>
                  </View>
                  {selected ? (
                    <View style={styles.selectedRow}>
                      <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                      <Text style={styles.selectedText}>مغازه فعال</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })
          )}

          {isSuperAdmin ? (
            <View style={styles.formCard}>
              <Pressable style={styles.formHeader} onPress={() => setShowForm((value) => !value)}>
                <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
                <Text style={styles.formTitle}>افزودن مغازه جدید</Text>
              </Pressable>

              {showForm ? (
                <View style={styles.form}>
                  <Text style={styles.label}>نام مغازه</Text>
                  <View style={styles.inputWrap}>
                    <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="مغازه دو" />
                  </View>

                  <Text style={styles.label}>کد</Text>
                  <View style={styles.inputWrap}>
                    <TextInput style={styles.input} value={code} onChangeText={setCode} placeholder="STORE-2" />
                  </View>

                  <Text style={styles.label}>تلفن</Text>
                  <View style={styles.inputWrap}>
                    <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="09..." keyboardType="phone-pad" />
                  </View>

                  <Text style={styles.label}>آدرس</Text>
                  <View style={styles.inputWrap}>
                    <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="آدرس مغازه" />
                  </View>

                  <ToggleRow label="فعال باشد" hint={isActive ? "مغازه فعال است" : "مغازه غیرفعال است"} value={isActive} onChange={setIsActive} />

                  <PrimaryButton label="ساخت مغازه" onPress={submit} loading={saving} disabled={saving} style={{ marginTop: spacing.md }} />
                </View>
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { padding: spacing.lg, paddingBottom: 120 },
    center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      marginBottom: spacing.md,
      ...shadow.card,
    },
    cardSelected: { borderColor: colors.primary },
    cardTop: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
    icon: {
      width: 44,
      height: 44,
      borderRadius: radius.lg,
      backgroundColor: colors.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    body: { flex: 1 },
    name: { color: colors.fg, fontSize: 14, fontWeight: "800", textAlign: "right" },
    meta: { color: colors.muted, fontSize: 11, marginTop: 3, textAlign: "right" },
    badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.full },
    badgeText: { fontSize: 10.5, fontWeight: "700" },
    selectedRow: { flexDirection: "row-reverse", alignItems: "center", gap: 6, marginTop: spacing.sm },
    selectedText: { color: colors.success, fontSize: 11, fontWeight: "700" },
    formCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      ...shadow.card,
    },
    formHeader: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.sm },
    formTitle: { color: colors.fg, fontSize: 14, fontWeight: "800" },
    form: { marginTop: spacing.md, gap: spacing.sm },
    label: { color: colors.muted, fontSize: 11.5, fontWeight: "700", textAlign: "right" },
    inputWrap: {
      backgroundColor: colors.surface2,
      borderRadius: radius.xl,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    input: { paddingVertical: 12, fontSize: 13, color: colors.fg },
  });
