import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useNavigation, useRoute } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";

import {
  createCategory,
  createCategoryAttribute,
  deleteCategoryAttribute,
  getCategory,
  getCategoryAttributes,
  updateCategory,
  updateCategoryAttribute,
  uploadCategoryImage,
} from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { ImagePickerField } from "../components/ImagePickerField";
import { ListActionButton } from "../components/ListActionButton";
import { PrimaryButton } from "../components/PrimaryButton";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

type Attr = {
  id: string;
  name: string;
  type: string;
  options: string[];
  isRequired: boolean;
  sortOrder: number;
};

const newAttr = (sortOrder: number): Attr => ({
  id: String(Date.now()),
  name: "",
  type: "select",
  options: [],
  isRequired: false,
  sortOrder,
});

export function CategoryWizardScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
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

  const [attrs, setAttrs] = useState<Attr[]>([newAttr(0)]);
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
          setAttrs(
            list.map((a: any) => ({
              id: a.id,
              name: a.name,
              type: a.type,
              options: a.options ? JSON.parse(a.options) : [],
              isRequired: !!a.isRequired,
              sortOrder: a.sortOrder ?? 0,
            })),
          );
        }
      } catch (error) {
        notifyError(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [isEdit, id]);

  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (res.canceled) return;
    const asset = res.assets?.[0];
    if (!asset?.uri) return;
    setImageUri(asset.uri);
    try {
      const form = new FormData();
      form.append("file", {
        uri: asset.uri,
        name: "category.jpg",
        type: "image/jpeg",
      } as any);
      const r = await uploadCategoryImage(form);
      const url = r?.data?.imageUrl ?? r?.imageUrl;
      if (url) setImageUrl(url);
    } catch (error) {
      notifyError(error);
    }
  };

  const step1Save = async () => {
    if (!name.trim()) {
      toast.error("نام دسته‌بندی را وارد کنید");
      return;
    }
    setSaving(true);
    try {
      const payload: any = {
        name: name.trim(),
        description: description.trim(),
        isActive,
      };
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
    } catch (error) {
      notifyError(error);
    } finally {
      setSaving(false);
    }
  };

  const addAttr = () => setAttrs((p) => [...p, newAttr(p.length)]);

  const removeAttr = (aid: string) => {
    setAttrs((p) => p.filter((a) => a.id !== aid));
    if (aid.length > 20) setRemovedAttrIds((p) => [...p, aid]);
  };

  const step2Save = async () => {
    const catId = createdId;
    if (!catId) {
      toast.error("ابتدا اطلاعات دسته‌بندی را ذخیره کنید");
      return;
    }
    const valid = attrs.filter((a) => a.name.trim());
    if (valid.length === 0) {
      toast.error("حداقل یک ویژگی با نام وارد کنید");
      return;
    }
    setSaving(true);
    try {
      await Promise.all([
        ...removedAttrIds.map((aid) => deleteCategoryAttribute(catId, aid)),
        ...valid
          .filter((a) => a.id.length > 20)
          .map((a) =>
            updateCategoryAttribute(catId, a.id, {
              name: a.name,
              type: a.type,
              options:
                a.type === "select"
                  ? JSON.stringify(a.options.filter((o) => o.trim()))
                  : undefined,
              isRequired: a.isRequired,
              sortOrder: a.sortOrder,
            }),
          ),
        ...valid
          .filter((a) => a.id.length <= 20)
          .map((a) =>
            createCategoryAttribute(catId, {
              name: a.name,
              type: a.type,
              options:
                a.type === "select"
                  ? JSON.stringify(a.options.filter((o) => o.trim()))
                  : undefined,
              isRequired: a.isRequired,
              sortOrder: a.sortOrder,
            }),
          ),
      ]);
      setStep(3);
    } catch (error) {
      notifyError(error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AdminHeader
        title={isEdit ? "ویرایش دسته‌بندی" : "ساخت مرحله‌ای دسته‌بندی"}
        subtitle="گام‌به‌گام"
        icon="grid"
        showBack
      />
      <View style={styles.steps}>
        <Text style={[styles.step, step >= 1 && styles.stepActive]}>۱. اطلاعات</Text>
        <Text style={[styles.step, step >= 2 && styles.stepActive]}>۲. ویژگی‌ها</Text>
        <Text style={[styles.step, step >= 3 && styles.stepActive]}>۳. تکمیل</Text>
      </View>

      {step === 1 && (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <Text style={styles.label}>نام</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="نام دسته" />
            <Text style={styles.label}>توضیحات</Text>
            <TextInput
              style={[styles.input, { minHeight: 80 }]}
              value={description}
              onChangeText={setDescription}
              placeholder="توضیحات"
              multiline
            />
            <View style={styles.switchRow}>
              <Text style={styles.label}>فعال</Text>
              <Switch value={isActive} onValueChange={setIsActive} trackColor={{ true: colors.primary }} />
            </View>
            <ImagePickerField
              imageUri={imageUri ?? imageUrl}
              onPress={pickImage}
              label="انتخاب تصویر"
              style={{ height: 120, marginBottom: spacing.md }}
            />
            <PrimaryButton
              label="مرحلهٔ بعد"
              onPress={step1Save}
              loading={saving}
              disabled={saving}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {step === 2 && (
        <View style={{ flex: 1 }}>
          <FlatList
            data={attrs}
            keyExtractor={(i) => i.id}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item, index }) => (
              <View style={styles.attrCard}>
                <TextInput
                  style={styles.input}
                  value={item.name}
                  onChangeText={(v) =>
                    setAttrs((p) => p.map((a) => (a.id === item.id ? { ...a, name: v } : a)))
                  }
                  placeholder="نام ویژگی"
                />
                <View style={styles.typeRow}>
                  {["select", "text", "number"].map((t) => (
                    <Pressable
                      key={t}
                      style={[styles.typeChip, item.type === t && styles.typeChipActive]}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: item.type === t }}
                      accessibilityLabel={`نوع ویژگی: ${t}`}
                      onPress={() =>
                        setAttrs((p) =>
                          p.map((a) =>
                            a.id === item.id
                              ? { ...a, type: t, options: t === "select" ? a.options : [] }
                              : a,
                          ),
                        )
                      }
                    >
                      <Text style={[styles.typeText, item.type === t && styles.typeTextActive]}>
                        {t}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Pressable
                  style={styles.toggleReq}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.isRequired }}
                  onPress={() =>
                    setAttrs((p) =>
                      p.map((a) => (a.id === item.id ? { ...a, isRequired: !a.isRequired } : a)),
                    )
                  }
                >
                  <Text style={styles.label}>{item.isRequired ? "اجباری ✓" : "اختیاری"}</Text>
                </Pressable>
                {item.type === "select" && (
                  <View style={{ gap: 6 }}>
                    {item.options.map((opt, idx) => (
                      <TextInput
                        key={idx}
                        style={styles.input}
                        value={opt}
                        onChangeText={(v) =>
                          setAttrs((p) =>
                            p.map((a) =>
                              a.id === item.id
                                ? {
                                    ...a,
                                    options: a.options.map((o, i) => (i === idx ? v : o)),
                                  }
                                : a,
                            ),
                          )
                        }
                        placeholder={`گزینه ${idx + 1}`}
                      />
                    ))}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="افزودن گزینه"
                      onPress={() =>
                        setAttrs((p) =>
                          p.map((a) =>
                            a.id === item.id ? { ...a, options: [...a.options, ""] } : a,
                          ),
                        )
                      }
                    >
                      <Text style={styles.addOption}>+ گزینه</Text>
                    </Pressable>
                  </View>
                )}
                <ListActionButton
                  icon="trash"
                  tone="danger"
                  compact
                  onPress={() => removeAttr(item.id)}
                />
              </View>
            )}
            ListFooterComponent={<View style={{ height: spacing.xl }} />}
          />
          <Pressable
            style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="افزودن ویژگی"
            onPress={addAttr}
          >
            <Ionicons name="add" size={18} color="#0b0b12" />
            <Text style={styles.addText}>افزودن ویژگی</Text>
          </Pressable>
          <View style={styles.row}>
            <Pressable
              style={({ pressed }) => [
                styles.cancelBtn,
                pressed && styles.pressed,
                saving && styles.pressed,
              ]}
              disabled={saving}
              onPress={() => setStep(1)}
            >
              <Text style={styles.cancelText}>قبلی</Text>
            </Pressable>
            <PrimaryButton
              label="ذخیره ویژگی‌ها"
              onPress={step2Save}
              loading={saving}
              disabled={saving}
              style={{ flex: 2 }}
            />
          </View>
        </View>
      )}

      {step === 3 && (
        <View style={styles.center}>
          <Ionicons name="checkmark-circle" size={64} color={colors.success} />
          <Text style={styles.doneText}>دسته‌بندی با موفقیت ذخیره شد</Text>
          <PrimaryButton
            label="بازگشت به لیست"
            onPress={() => navigation.goBack()}
            style={{ width: 220 }}
          />
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
    steps: {
      flexDirection: "row-reverse",
      justifyContent: "center",
      gap: spacing.lg,
      padding: spacing.md,
    },
    step: { color: colors.muted, fontSize: 12, fontWeight: "700" },
    stepActive: { color: colors.primary },
    form: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
    label: { color: colors.muted, fontSize: 12, marginTop: spacing.sm },
    input: {
      backgroundColor: colors.surface2,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      color: colors.fg,
    },
    switchRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: spacing.sm,
    },
    content: { padding: spacing.lg, paddingBottom: spacing.md },
    attrCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      marginBottom: spacing.md,
      gap: spacing.sm,
      ...shadow.card,
    },
    typeRow: { flexDirection: "row-reverse", gap: spacing.sm },
    typeChip: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    typeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    typeText: { fontSize: 12, color: colors.fg },
    typeTextActive: { color: "#fff" },
    toggleReq: { paddingVertical: spacing.xs },
    addOption: { color: colors.primary, fontWeight: "700" },
    addBtn: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: colors.secondary,
      borderRadius: radius.lg,
      padding: spacing.md,
      marginHorizontal: spacing.lg,
    },
    addText: { color: "#0b0b12", fontWeight: "700" },
    pressed: { opacity: 0.9 },
    row: { flexDirection: "row-reverse", gap: spacing.md, padding: spacing.lg },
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
    doneText: { fontSize: 18, fontWeight: "800", marginTop: spacing.md, color: colors.fg },
  });
