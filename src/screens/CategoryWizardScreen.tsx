import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRoute } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Switch, TextInput, View, Image } from "react-native";
import { useNavigation } from "@react-navigation/native";

import { createCategory, createCategoryAttribute, deleteCategoryAttribute, getCategory, getCategoryAttributes, updateCategory, updateCategoryAttribute, uploadCategoryImage } from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { ListActionButton } from "../components/ListActionButton";
import { ImagePickerField } from "../components/ImagePickerField";
import { Text } from "../components/Typography";
import { colors, radius, shadow, spacing } from "../theme";

type Attr = { id: string; name: string; type: string; options: string[]; isRequired: boolean; sortOrder: number };

export function CategoryWizardScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const id = route.params?.id;
  const isEdit = !!id;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const [attrs, setAttrs] = useState<Attr[]>([{ id: String(Date.now()), name: "", type: "select", options: [], isRequired: false, sortOrder: 0 }]);
  const [removedAttrIds, setRemovedAttrIds] = useState<string[]>([]);
  const [createdId, setCreatedId] = useState<string | null>(id ?? null);

  useEffect(() => {
    if (!isEdit || !id) return;
    (async () => {
      try {
        const cat = await getCategory(id);
        const c = cat?.data ?? cat;
        setName(c.name ?? "");
        setDescription(c.description ?? "");
        setIsActive(c.isActive ?? true);
        if (c.imageUrl) setImageUrl(c.imageUrl);
        const aRes = await getCategoryAttributes(id);
        const list = Array.isArray(aRes) ? aRes : (aRes?.data ?? []);
        if (list.length) {
          setAttrs(list.map((a: any) => ({
            id: a.id,
            name: a.name,
            type: a.type,
            options: a.options ? JSON.parse(a.options) : [],
            isRequired: !!a.isRequired,
            sortOrder: a.sortOrder ?? 0,
          })));
        }
      } catch {}
      finally { setLoading(false); }
    })();
  }, [isEdit, id]);

  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (res.canceled) return;
    const asset = res.assets?.[0];
    if (!asset?.uri) return;
    setImageUri(asset.uri);
    // upload
    try {
      const form = new FormData();
      form.append("file", { uri: asset.uri, name: "category.jpg", type: "image/jpeg" } as any);
      const r = await uploadCategoryImage(form);
      const url = r?.data?.imageUrl ?? r?.imageUrl;
      if (url) setImageUrl(url);
    } catch {}
  };

  const step1Save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload: any = { name: name.trim(), description: description.trim(), isActive };
      if (imageUrl) payload.imageUrl = imageUrl;
      let catId = createdId;
      if (isEdit && id) {
        await updateCategory(id, payload);
        catId = id;
      } else {
        const r = await createCategory(payload);
        catId = r?.data?.id ?? r?.id;
        setCreatedId(catId);
      }
      setStep(2);
    } catch {} finally { setSaving(false); }
  };

  const addAttr = () => setAttrs((p) => [...p, { id: String(Date.now()), name: "", type: "select", options: [], isRequired: false, sortOrder: p.length }]);
  const removeAttr = (aid: string) => {
    setAttrs((p) => p.filter((a) => a.id !== aid));
    if (aid.length > 20) setRemovedAttrIds((p) => [...p, aid]);
  };

  const step2Save = async () => {
    const catId = createdId;
    if (!catId) return;
    const valid = attrs.filter((a) => a.name.trim());
    if (valid.length === 0) return;
    setSaving(true);
    try {
      await Promise.all([
        ...removedAttrIds.map((aid) => deleteCategoryAttribute(catId, aid)),
        ...valid.filter((a) => a.id.length > 20).map((a) =>
          updateCategoryAttribute(catId, a.id, {
            name: a.name,
            type: a.type,
            options: a.type === "select" ? JSON.stringify(a.options.filter((o) => o.trim())) : undefined,
            isRequired: a.isRequired,
            sortOrder: a.sortOrder,
          })
        ),
        ...valid.filter((a) => a.id.length <= 20).map((a) =>
          createCategoryAttribute(catId, {
            name: a.name,
            type: a.type,
            options: a.type === "select" ? JSON.stringify(a.options.filter((o) => o.trim())) : undefined,
            isRequired: a.isRequired,
            sortOrder: a.sortOrder,
          })
        ),
      ]);
      setStep(3);
    } catch {} finally { setSaving(false); }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>;

  return (
    <View style={styles.screen}>
      <AdminHeader title={isEdit ? "ویرایش دسته‌بندی" : "Wizard دسته‌بندی"} subtitle="گام‌به‌گام" icon="grid" showBack />
      <View style={styles.steps}>
        <Text style={[styles.step, step >= 1 && styles.stepActive]}>۱. اطلاعات</Text>
        <Text style={[styles.step, step >= 2 && styles.stepActive]}>۲. ویژگی‌ها</Text>
        <Text style={[styles.step, step >= 3 && styles.stepActive]}>۳. تکمیل</Text>
      </View>

      {step === 1 && (
        <View style={styles.form}>
          <Text style={styles.label}>نام</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="نام دسته" placeholderTextColor={colors.muted} />
          <Text style={styles.label}>توضیحات</Text>
          <TextInput style={[styles.input, { minHeight: 80 }]} value={description} onChangeText={setDescription} placeholder="توضیحات" placeholderTextColor={colors.muted} multiline />
          <View style={styles.switchRow}>
            <Text style={styles.label}>فعال</Text>
            <Switch value={isActive} onValueChange={setIsActive} trackColor={{ true: colors.primary }} />
          </View>
          <ImagePickerField imageUri={imageUri ?? imageUrl} onPress={pickImage} label="انتخاب تصویر" style={{ height: 120, marginBottom: spacing.md }} />
          <PrimaryButton label="مرحلهٔ بعد" onPress={step1Save} loading={saving} disabled={saving} style={{ flex: 1 }} />
        </View>
      )}

      {step === 2 && (
        <View style={{ flex: 1 }}>
          <FlatList data={attrs} keyExtractor={(i) => i.id} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <View style={styles.attrCard}>
                <TextInput style={styles.input} value={item.name} onChangeText={(v) => setAttrs((p) => p.map((a) => a.id === item.id ? { ...a, name: v } : a))} placeholder="نام ویژگی" placeholderTextColor={colors.muted} />
                <View style={styles.typeRow}>
                  {["select", "text", "number"].map((t) => (
                    <Pressable key={t} style={[styles.typeChip, item.type === t && styles.typeChipActive]} onPress={() => setAttrs((p) => p.map((a) => a.id === item.id ? { ...a, type: t, options: t === "select" ? a.options : [] } : a))}>
                      <Text style={[styles.typeText, item.type === t && styles.typeTextActive]}>{t}</Text>
                    </Pressable>
                  ))}
                </View>
                <Pressable style={styles.toggleReq} onPress={() => setAttrs((p) => p.map((a) => a.id === item.id ? { ...a, isRequired: !a.isRequired } : a))}>
                  <Text style={styles.label}>{item.isRequired ? "اجباری ✓" : "اختیاری"}</Text>
                </Pressable>
                {item.type === "select" && (
                  <View style={{ gap: 6 }}>
                    {item.options.map((opt, idx) => (
                      <TextInput key={idx} style={styles.input} value={opt} onChangeText={(v) => setAttrs((p) => p.map((a) => a.id === item.id ? { ...a, options: a.options.map((o, i) => i === idx ? v : o) } : a))} placeholder={`گزینه ${idx + 1}`} placeholderTextColor={colors.muted} />
                    ))}
                    <Pressable onPress={() => setAttrs((p) => p.map((a) => a.id === item.id ? { ...a, options: [...a.options, ""] } : a))}>
                      <Text style={{ color: colors.primary, fontWeight: "700" }}>+ گزینه</Text>
                    </Pressable>
                  </View>
                )}
                <ListActionButton icon="trash" tone="danger" compact onPress={() => removeAttr(item.id)} />
              </View>
            )}
          />
          <Pressable style={styles.addBtn} onPress={addAttr}>
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addText}>افزودن ویژگی</Text>
          </Pressable>
          <View style={styles.row}>
            <Pressable style={styles.cancelBtn} onPress={() => setStep(1)}><Text style={styles.cancelText}>قبلی</Text></Pressable>
            <PrimaryButton label="ذخیره ویژگی‌ها" onPress={step2Save} loading={saving} disabled={saving} style={{ flex: 2 }} />
          </View>
        </View>
      )}

      {step === 3 && (
        <View style={styles.center}>
          <Ionicons name="checkmark-circle" size={64} color={colors.success} />
          <Text style={styles.doneText}>دسته‌بندی با موفقیت ذخیره شد</Text>
          <PrimaryButton label="بازگشت به لیست" onPress={() => navigation.goBack()} style={{ width: 220 }} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  steps: { flexDirection: "row", justifyContent: "center", gap: 12, padding: spacing.md },
  step: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  stepActive: { color: colors.primary },
  form: { padding: spacing.lg, gap: spacing.sm },
  label: { color: colors.muted, fontSize: 12, marginTop: spacing.sm },
  input: { backgroundColor: colors.surface2, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, color: colors.fg, fontFamily: "Vazirmatn_400Regular", textAlign: "right", writingDirection: "rtl" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.sm },
  imageBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.secondary, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.md },
  imageBtnText: { color: "#fff", fontWeight: "700" },
  preview: { width: 120, height: 120, borderRadius: radius.lg, marginTop: spacing.md, alignSelf: "center" },
  saveBtn: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: spacing.md, alignItems: "center", marginTop: spacing.md },
  saveText: { color: "#fff", fontWeight: "700" },
  content: { padding: spacing.lg, paddingBottom: 40 },
  attrCard: { backgroundColor: colors.surface, borderRadius: radius.xxl, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.md, gap: spacing.sm, ...shadow.card },
  typeRow: { flexDirection: "row", gap: spacing.sm },
  typeChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.lg, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border },
  typeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeText: { fontSize: 12, color: colors.fg },
  typeTextActive: { color: "#fff" },
  toggleReq: { paddingVertical: spacing.xs },
  deleteBtn: { alignSelf: "flex-end", padding: spacing.xs },
  addBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.secondary, borderRadius: radius.lg, padding: spacing.md, margin: spacing.lg },
  addText: { color: "#fff", fontWeight: "700" },
  row: { flexDirection: "row", gap: spacing.md, padding: spacing.lg },
  cancelBtn: { flex: 1, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, alignItems: "center" },
  cancelText: { color: colors.muted, fontWeight: "700" },
  doneText: { fontSize: 18, fontWeight: "800", marginTop: spacing.md },
});