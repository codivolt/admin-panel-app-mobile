import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import {
  createCategory,
  createCategoryAttribute,
  deleteCategoryAttribute,
  getCategory,
  getCategoryAttributes,
  imageFormData,
  resolveImage,
  updateCategory,
  updateCategoryAttribute,
  uploadCategoryImage,
} from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { ImagePickerField } from "../components/ImagePickerField";
import { PrimaryButton } from "../components/PrimaryButton";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { toFaDigits } from "../utils/format";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Step = 1 | 2 | 3;
type AttributeType = "select" | "text" | "number";

type AttributeDraft = {
  id: string;
  persisted: boolean;
  name: string;
  type: AttributeType;
  options: string[];
  isRequired: boolean;
  sortOrder: number;
};

const STEPS: { n: Step; label: string }[] = [
  { n: 1, label: "اطلاعات دسته" },
  { n: 2, label: "ویژگی‌ها" },
  { n: 3, label: "پایان" },
];

const TYPES: { key: AttributeType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: "select", label: "انتخابی", icon: "list-outline" },
  { key: "text", label: "متنی", icon: "text-outline" },
  { key: "number", label: "عددی", icon: "calculator-outline" },
];

const newAttribute = (index: number): AttributeDraft => ({
  id: `n${Date.now().toString(36)}${index}`,
  persisted: false,
  name: "",
  type: "select",
  options: [],
  isRequired: false,
  sortOrder: index,
});

const parseOptions = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return value.split(",").map((v) => v.trim()).filter(Boolean);
  }
};

const attributePayload = (attr: AttributeDraft) => ({
  name: attr.name.trim(),
  type: attr.type,
  options:
    attr.type === "select"
      ? JSON.stringify(attr.options.map((o) => o.trim()).filter(Boolean))
      : undefined,
  isRequired: attr.isRequired,
  sortOrder: attr.sortOrder,
});

export function CategoryFormScreen() {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const params = useRoute().params as { id?: string } | undefined;
  const id = params?.id;
  const isEdit = !!id;

  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [categoryId, setCategoryId] = useState<string | null>(id ?? null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [attributes, setAttributes] = useState<AttributeDraft[]>([]);
  const [removedIds, setRemovedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!isEdit || !id) return;
    (async () => {
      try {
        const categoryRes: any = await getCategory(id);
        const category = categoryRes?.data ?? categoryRes;
        setName(category?.name ?? "");
        setDescription(category?.description ?? "");
        setIsActive(category?.isActive ?? true);
        if (category?.imageUrl) setImageUrl(category.imageUrl);

        const attributeRes: any = await getCategoryAttributes(id);
        const list: any[] = Array.isArray(attributeRes)
          ? attributeRes
          : attributeRes?.data ?? [];
        setAttributes(
          list.map((attr, index) => ({
            id: attr.id,
            persisted: true,
            name: attr.name ?? "",
            type: (attr.type ?? "select") as AttributeType,
            options: parseOptions(attr.options),
            isRequired: !!attr.isRequired,
            sortOrder: attr.sortOrder ?? index,
          })),
        );
      } catch (e) {
        notifyError(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  const pickImage = async () => {
    try {
      if (Platform.OS !== "web") {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          toast.error("برای انتخاب تصویر، دسترسی به گالری لازم است");
          return;
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });
      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (!asset) return;

      setImagePreview(asset.uri);
      setUploading(true);
      const res: any = await uploadCategoryImage(imageFormData(asset));
      const url = res?.data?.imageUrl ?? res?.imageUrl;
      if (url) {
        setImageUrl(url);
      } else {
        setImagePreview(null);
        toast.error("آپلود تصویر ناموفق بود");
      }
    } catch (e) {
      setImagePreview(null);
      notifyError(e);
    } finally {
      setUploading(false);
    }
  };

  const saveInfo = async () => {
    if (!name.trim()) {
      toast.error("نام دسته‌بندی را وارد کنید");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        isActive,
        ...(imageUrl ? { imageUrl } : {}),
      };
      if (categoryId) {
        await updateCategory(categoryId, payload);
      } else {
        const res: any = await createCategory(payload);
        const created = res?.data?.id ?? res?.id;
        if (!created) throw new Error("ساخت دسته‌بندی ناموفق بود");
        setCategoryId(created);
      }
      setStep(2);
    } catch (e) {
      notifyError(e);
    } finally {
      setSaving(false);
    }
  };

  const updateAttribute = (attrId: string, patch: Partial<AttributeDraft>) =>
    setAttributes((prev) => prev.map((a) => (a.id === attrId ? { ...a, ...patch } : a)));

  const addAttribute = () =>
    setAttributes((prev) => [...prev, newAttribute(prev.length)]);

  const removeAttribute = (attr: AttributeDraft) => {
    setAttributes((prev) => prev.filter((a) => a.id !== attr.id));
    if (attr.persisted) setRemovedIds((prev) => [...prev, attr.id]);
  };

  const finish = async (skip = false) => {
    const valid = attributes.filter((a) => a.name.trim());

    if (!skip) {
      if (valid.length === 0) {
        toast.error("حداقل یک ویژگی با نام معتبر وارد کنید یا این مرحله را رد کنید");
        return;
      }
      const emptySelect = valid.find(
        (a) => a.type === "select" && a.options.filter((o) => o.trim()).length === 0,
      );
      if (emptySelect) {
        toast.error(`برای ویژگی «${emptySelect.name.trim()}» حداقل یک گزینه اضافه کنید`);
        return;
      }
    }

    if (!categoryId) {
      toast.error("ابتدا اطلاعات دسته‌بندی را ذخیره کنید");
      return;
    }

    setSaving(true);
    try {
      if (!skip) {
        await Promise.all([
          ...removedIds.map((attrId) => deleteCategoryAttribute(categoryId, attrId)),
          ...valid
            .filter((a) => a.persisted)
            .map((a) => updateCategoryAttribute(categoryId, a.id, attributePayload(a))),
          ...valid
            .filter((a) => !a.persisted)
            .map((a) => createCategoryAttribute(categoryId, attributePayload(a))),
        ]);
      }
      setStep(3);
    } catch (e) {
      notifyError(e);
    } finally {
      setSaving(false);
    }
  };

  const resetForNew = () => {
    setStep(1);
    setCategoryId(null);
    setName("");
    setDescription("");
    setIsActive(true);
    setImageUrl(null);
    setImagePreview(null);
    setAttributes([]);
    setRemovedIds([]);
  };

  const preview = imagePreview ?? resolveImage(imageUrl);
  const stepProgress = `${(step / STEPS.length) * 100}%` as `${number}%`;

  return (
    <View style={styles.screen}>
      <AdminHeader
        title={isEdit ? "ویرایش دسته‌بندی" : "دسته‌بندی جدید"}
        subtitle={`گام ${toFaDigits(step)} از ${toFaDigits(STEPS.length)}`}
        icon="folder-open" showBack
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <>
          <View style={styles.stepsWrap}>
            <View style={styles.progressTrack}>
              <LinearGradient
                colors={[colors.primary, "#FF8A3D"]}
                start={{ x: 1, y: 0 }}
                end={{ x: 0, y: 0 }}
                style={[styles.progressFill, { width: stepProgress }]}
              />
            </View>
            <View style={styles.stepsLabels}>
              {STEPS.map((s) => {
                const active = step === s.n;
                const done = step > s.n;
                return (
                  <View key={s.n} style={styles.stepLabelWrap}>
                    {done ? (
                      <Ionicons name="checkmark-circle" size={13} color={colors.success} />
                    ) : null}
                    <Text
                      style={[
                        styles.stepLabel,
                        (active || done) && styles.stepLabelActive,
                      ]}
                    >
                      {s.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {step === 1 ? (
                <>
                  <ImagePickerField imageUri={preview} onPress={pickImage} loading={uploading} label="افزودن تصویر دسته" hint="JPG یا PNG – اختیاری" style={styles.imagePicker} />

                  <View style={styles.field}>
                    <Text style={styles.label}>نام دسته‌بندی</Text>
                    <View style={styles.inputWrap}>
                      <TextInput
                        style={styles.input}
                        placeholder="مثلاً موبایل و تبلت"
                        value={name}
                        onChangeText={setName}
                      />
                    </View>
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>توضیحات</Text>
                    <View style={[styles.inputWrap, styles.multilineWrap]}>
                      <TextInput
                        style={[styles.input, styles.multiline]}
                        placeholder="توضیح کوتاه درباره این دسته (اختیاری)"
                        value={description}
                        onChangeText={setDescription}
                        multiline
                      />
                    </View>
                  </View>

                  <Pressable
                    style={styles.toggleRow}
                    onPress={() => setIsActive((v) => !v)}
                  >
                    <View style={styles.toggleTextWrap}>
                      <Text style={styles.label}>نمایش در فروشگاه</Text>
                      <Text style={styles.toggleSub}>
                        {isActive ? "این دسته فعال است" : "این دسته غیرفعال است"}
                      </Text>
                    </View>
                    <View style={[styles.switch, isActive && styles.switchOn]}>
                      <View
                        style={[
                          styles.switchKnob,
                          isActive && { transform: [{ translateX: 20 }] },
                        ]}
                      />
                    </View>
                  </Pressable>

                  <PrimaryButton label="مرحله بعد: ویژگی‌ها" onPress={saveInfo} loading={saving} disabled={saving || uploading} icon="arrow-back" style={{ marginTop: spacing.md }} />
                </>
              ) : null}

              {step === 2 ? (
                <>
                  <View style={styles.infoCard}>
                    <View style={styles.infoIcon}>
                      <Ionicons name="sparkles" size={15} color={colors.secondary} />
                    </View>
                    <Text style={styles.infoText}>
                      ویژگی‌ها مشخصات محصولات این دسته را تعریف می‌کنند؛ مثل رنگ، حجم یا تعداد
                      هسته. می‌توانید این مرحله را رد کنید.
                    </Text>
                  </View>

                  {attributes.length === 0 ? (
                    <View style={styles.emptyAttrs}>
                      <Ionicons name="options-outline" size={22} color={colors.muted} />
                      <Text style={styles.emptyText}>هنوز ویژگی‌ای اضافه نشده است</Text>
                    </View>
                  ) : null}

                  {attributes.map((attr, index) => (
                    <View key={attr.id} style={styles.attrCard}>
                      <View style={styles.attrHead}>
                        <View style={styles.attrIndex}>
                          <Text style={styles.attrIndexText}>{toFaDigits(index + 1)}</Text>
                        </View>
                        <Text style={styles.attrTitle} numberOfLines={1}>
                          {attr.name.trim() || "ویژگی جدید"}
                        </Text>
                        <Pressable
                          hitSlop={8}
                          onPress={() => removeAttribute(attr)}
                          style={styles.attrRemove}
                        >
                          <Ionicons name="trash-outline" size={15} color={colors.danger} />
                        </Pressable>
                      </View>

                      <TextInput
                        style={styles.attrInput}
                        placeholder="نام ویژگی، مثلاً رنگ"
                        value={attr.name}
                        onChangeText={(value) => updateAttribute(attr.id, { name: value })}
                      />

                      <View style={styles.typeRow}>
                        {TYPES.map((type) => {
                          const active = attr.type === type.key;
                          return (
                            <Pressable
                              key={type.key}
                              onPress={() =>
                                updateAttribute(attr.id, {
                                  type: type.key,
                                  options: type.key === "select" ? attr.options : [],
                                })
                              }
                              style={[styles.typeChip, active && styles.typeChipActive]}
                            >
                              <Ionicons
                                name={type.icon}
                                size={13}
                                color={active ? "#0b0b12" : colors.muted}
                              />
                              <Text
                                style={[styles.typeText, active && styles.typeTextActive]}
                              >
                                {type.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>

                      <Pressable
                        onPress={() =>
                          updateAttribute(attr.id, { isRequired: !attr.isRequired })
                        }
                        style={styles.requiredRow}
                      >
                        <View
                          style={[styles.checkbox, attr.isRequired && styles.checkboxOn]}
                        >
                          {attr.isRequired ? (
                            <Ionicons name="checkmark" size={12} color={colors.primary} />
                          ) : null}
                        </View>
                        <Text style={styles.requiredText}>
                          {attr.isRequired ? "پر کردن این ویژگی اجباری است" : "اختیاری"}
                        </Text>
                      </Pressable>

                      {attr.type === "select" ? (
                        <View style={styles.options}>
                          {attr.options.map((option, optionIndex) => (
                            <View key={`${attr.id}-${optionIndex}`} style={styles.optionRow}>
                              <TextInput
                                style={[styles.attrInput, styles.optionInput]}
                                placeholder={`گزینه ${toFaDigits(optionIndex + 1)}`}
                                value={option}
                                onChangeText={(value) =>
                                  updateAttribute(attr.id, {
                                    options: attr.options.map((o, i) =>
                                      i === optionIndex ? value : o,
                                    ),
                                  })
                                }
                              />
                              <Pressable
                                hitSlop={8}
                                onPress={() =>
                                  updateAttribute(attr.id, {
                                    options: attr.options.filter((_, i) => i !== optionIndex),
                                  })
                                }
                                style={styles.optionRemove}
                              >
                                <Ionicons name="close" size={14} color={colors.muted} />
                              </Pressable>
                            </View>
                          ))}
                          <Pressable
                            onPress={() =>
                              updateAttribute(attr.id, { options: [...attr.options, ""] })
                            }
                            style={styles.addOption}
                          >
                            <Ionicons name="add" size={14} color={colors.secondary} />
                            <Text style={styles.addOptionText}>افزودن گزینه</Text>
                          </Pressable>
                        </View>
                      ) : null}
                    </View>
                  ))}

                  <Pressable
                    onPress={addAttribute}
                    style={({ pressed }) => [styles.addAttrBtn, pressed && styles.pressed]}
                  >
                    <Ionicons name="add-circle-outline" size={17} color={colors.primary} />
                    <Text style={styles.addAttrText}>افزودن ویژگی جدید</Text>
                  </Pressable>

                  <View style={styles.footerRow}>
                    <Pressable
                      onPress={() => setStep(1)}
                      style={({ pressed }) => [styles.ghostBtn, pressed && styles.pressed]}
                    >
                      <Ionicons name="arrow-forward" size={15} color={colors.muted} />
                      <Text style={styles.ghostText}>مرحله قبل</Text>
                    </Pressable>

                    <PrimaryButton label="ذخیره و پایان" onPress={() => finish()} loading={saving} disabled={saving} icon="checkmark" style={styles.footerPrimary} />
                  </View>

                  <Pressable
                    onPress={() => finish(true)}
                    disabled={saving}
                    style={styles.skipBtn}
                  >
                    <Text style={styles.skipText}>رد کردن ویژگی‌ها و پایان</Text>
                  </Pressable>
                </>
              ) : null}

              {step === 3 ? (
                <View style={styles.doneWrap}>
                  <LinearGradient
                    colors={["#34D399", "#0891B2"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.doneIcon}
                  >
                    <Ionicons name="checkmark" size={34} color="#04120f" />
                  </LinearGradient>
                  <Text style={styles.doneTitle}>
                    {isEdit ? "تغییرات ذخیره شد" : "دسته‌بندی ساخته شد"}
                  </Text>
                  <Text style={styles.doneText}>
                    «{name.trim()}» با {toFaDigits(attributes.filter((a) => a.name.trim()).length)}{" "}
                    ویژگی آماده است.
                  </Text>

                  <PrimaryButton label="بازگشت به فهرست دسته‌ها" onPress={() => navigation.goBack()} icon="arrow-back" style={styles.doneBtn} />

                  {!isEdit ? (
                    <Pressable onPress={resetForNew} style={styles.skipBtn}>
                      <Text style={styles.skipText}>افزودن دستهٔ دیگر</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </ScrollView>
          </KeyboardAvoidingView>
        </>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: spacing.lg, paddingBottom: 120 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.995 }] },

  stepsWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface2,
    overflow: "hidden",
  },
  progressFill: { position: "absolute", right: 0, top: 0, bottom: 0, borderRadius: radius.full },
  stepsLabels: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginTop: 8,
  },
  stepLabelWrap: { flexDirection: "row-reverse", alignItems: "center", gap: 4 },
  stepLabel: { color: colors.mutedSoft, fontSize: 11, fontWeight: "700" },
  stepLabelActive: { color: colors.fg },

  imagePicker: {
    height: 176,
    borderRadius: radius.xxl,
    overflow: "hidden",
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  preview: { width: "100%", height: "100%" },
  placeholder: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4 },
  placeholderIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,45,111,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,45,111,0.25)",
    marginBottom: 4,
  },
  placeholderTitle: { color: colors.fg, fontSize: 13, fontWeight: "800" },
  placeholderHint: { color: colors.muted, fontSize: 10.5, fontWeight: "600" },
  uploadOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(6,6,10,0.72)",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  uploadText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  editOverlay: {
    position: "absolute",
    bottom: 10,
    right: 10,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  editOverlayText: { color: "#0b0b12", fontSize: 10.5, fontWeight: "900" },

  field: { marginBottom: spacing.md },
  label: { color: colors.fgSoft, fontSize: 12, fontWeight: "700", marginBottom: 6 },
  inputWrap: {
    backgroundColor: colors.surface2,
    borderRadius: radius.xl,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: { paddingVertical: 13, fontSize: 13.5, color: colors.fg },
  multilineWrap: { paddingTop: 2 },
  multiline: { height: 84, textAlignVertical: "top" },

  toggleRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  toggleTextWrap: { flex: 1 },
  toggleSub: { color: colors.muted, fontSize: 11.5, marginTop: 2 },
  switch: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.surface2,
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  switchOn: { backgroundColor: colors.primary },
  switchKnob: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff" },

  primaryWrap: { borderRadius: radius.xl, overflow: "hidden", ...shadow.tint },
  primaryBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
  },
  primaryText: { color: "#0b0b12", fontSize: 13.5, fontWeight: "900" },

  infoCard: {
    flexDirection: "row-reverse",
    alignItems: "flex-start",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  infoIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.md,
    backgroundColor: colors.secondarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  infoText: { flex: 1, color: colors.muted, fontSize: 11.5, lineHeight: 19, textAlign: "right" },

  emptyAttrs: {
    alignItems: "center",
    gap: 6,
    paddingVertical: spacing.xl,
  },
  emptyText: { color: colors.muted, fontSize: 12, fontWeight: "600" },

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
  attrHead: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.sm },
  attrIndex: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: "rgba(255,45,111,0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  attrIndexText: { color: colors.primary, fontSize: 10.5, fontWeight: "900" },
  attrTitle: { flex: 1, color: colors.fg, fontSize: 12.5, fontWeight: "800", textAlign: "right" },
  attrRemove: {
    width: 28,
    height: 28,
    borderRadius: radius.md,
    backgroundColor: colors.dangerBg,
    alignItems: "center",
    justifyContent: "center",
  },
  attrInput: {
    backgroundColor: colors.surface2,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 12.5,
    color: colors.fg,
    fontFamily: "Vazirmatn_400Regular",
  },
  typeRow: { flexDirection: "row-reverse", gap: spacing.sm },
  typeChip: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 8,
    borderRadius: radius.lg,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeChipActive: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  typeText: { color: colors.muted, fontSize: 11, fontWeight: "800" },
  typeTextActive: { color: "#0b0b12" },

  requiredRow: { flexDirection: "row-reverse", alignItems: "center", gap: 7 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface2,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  requiredText: { color: colors.fgSoft, fontSize: 11.5, fontWeight: "600" },

  options: { gap: 6 },
  optionRow: { flexDirection: "row-reverse", alignItems: "center", gap: 6 },
  optionInput: { flex: 1 },
  optionRemove: {
    width: 26,
    height: 26,
    borderRadius: radius.md,
    backgroundColor: colors.surface2,
    alignItems: "center",
    justifyContent: "center",
  },
  addOption: { flexDirection: "row-reverse", alignItems: "center", gap: 4, paddingVertical: 2 },
  addOptionText: { color: colors.secondary, fontSize: 11, fontWeight: "800" },

  addAttrBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 13,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(255,45,111,0.4)",
    backgroundColor: colors.primarySoft,
    marginBottom: spacing.md,
  },
  addAttrText: { color: colors.primary, fontSize: 12.5, fontWeight: "800" },

  footerRow: { flexDirection: "row-reverse", gap: spacing.sm },
  footerPrimary: { flex: 1 },
  ghostBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  ghostText: { color: colors.muted, fontSize: 12, fontWeight: "800" },

  skipBtn: { alignItems: "center", paddingVertical: spacing.md },
  skipText: { color: colors.muted, fontSize: 11.5, fontWeight: "700", textDecorationLine: "underline" },

  doneWrap: { alignItems: "center", paddingTop: spacing.xxl },
  doneIcon: {
    width: 76,
    height: 76,
    borderRadius: radius.xxl,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
    ...shadow.tint,
  },
  doneTitle: { color: colors.fg, fontSize: 17, fontWeight: "900" },
  doneText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 6,
  },
  doneBtn: { alignSelf: "stretch", marginTop: spacing.xl },
});
