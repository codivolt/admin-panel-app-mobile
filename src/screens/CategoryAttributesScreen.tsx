import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Controller, useForm } from "react-hook-form";

import {
  createCategoryAttribute,
  deleteCategoryAttribute,
  getCategoryAttributes,
  updateCategoryAttribute,
} from "../api/client";
import type { CategoryAttribute, CategoryAttributeType } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { Badge } from "../components/Badge";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "CategoryAttributes">;

const TYPE_LABELS: Record<CategoryAttributeType, string> = {
  text: "متن",
  number: "عدد",
  select: "لیست انتخاب",
  boolean: "بله-خیر",
};

const TYPES: CategoryAttributeType[] = ["text", "number", "select", "boolean"];

interface FormValues {
  name: string;
  type: CategoryAttributeType;
  options: string;
  isRequired: boolean;
  sortOrder: string;
}

export function CategoryAttributesScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { categoryId, categoryName } = route.params;
  const [attrs, setAttrs] = useState<CategoryAttribute[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<CategoryAttribute | null>(null);
  const [saving, setSaving] = useState(false);

  const form = useForm<FormValues>({
    defaultValues: { name: "", type: "text", options: "", isRequired: false, sortOrder: "0" },
  });

  const load = async () => {
    setLoading(true);
    try {
      setAttrs(await getCategoryAttributes(categoryId));
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [categoryId]);

  const openAdd = () => {
    setEditing(null);
    form.reset({ name: "", type: "text", options: "", isRequired: false, sortOrder: "0" });
    setModalVisible(true);
  };

  const openEdit = (a: CategoryAttribute) => {
    setEditing(a);
    let opts = "";
    if (a.options) {
      try {
        opts = (JSON.parse(a.options) as string[]).join("، ");
      } catch {
        opts = a.options;
      }
    }
    form.reset({
      name: a.name,
      type: a.type,
      options: opts,
      isRequired: a.isRequired ?? false,
      sortOrder: String(a.sortOrder ?? 0),
    });
    setModalVisible(true);
  };

  const remove = async (id: string) => {
    try {
      await deleteCategoryAttribute(categoryId, id);
      setAttrs((cur) => cur.filter((a) => a.id !== id));
    } catch {}
  };

  const onSubmit = form.handleSubmit(async (data) => {
    setSaving(true);
    try {
      let options: string | undefined;
      if (data.type === "select") {
        const list = data.options
          .split(/[,،]/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (list.length === 0) {
          toast.error("برای نوع لیست انتخاب، حداقل یک گزینه وارد کنید");
          setSaving(false);
          return;
        }
        options = JSON.stringify(list);
      }
      const payload = {
        name: data.name.trim(),
        type: data.type,
        options,
        isRequired: data.isRequired,
        sortOrder: parseInt(data.sortOrder) || 0,
      };
      if (editing) {
        await updateCategoryAttribute(categoryId, editing.id, payload);
      } else {
        await createCategoryAttribute(categoryId, payload);
      }
      setModalVisible(false);
      load();
    } catch (e) {
      notifyError(e);
    } finally {
      setSaving(false);
    }
  });

  const selectedType = form.watch("type");

  return (
    <View style={styles.screen}>
      <AdminHeader
        title="ویژگی‌ها"
        subtitle={categoryName}
        icon="options"
      />

      <View style={styles.toolbar}>
        <Pressable style={styles.addBtn} onPress={openAdd}>
          <Ionicons name="add" size={18} color={colors.primary} />
          <Text style={styles.addText}>افزودن ویژگی</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {attrs.length === 0 ? (
            <Text style={styles.empty}>ویژگی‌ای ثبت نشده است</Text>
          ) : (
            attrs.map((a) => (
              <View key={a.id} style={styles.card}>
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name}>{a.name}</Text>
                    <Badge label={TYPE_LABELS[a.type]} color="info" />
                    {a.isRequired ? <Badge label="اجباری" color="warning" /> : null}
                  </View>
                  {a.options ? (
                    <View style={styles.optRow}>
                      {(() => {
                        try {
                          const list = JSON.parse(a.options) as string[];
                          return list.slice(0, 3).map((o, i) => (
                            <Badge key={i} label={o} color="primary" />
                          ));
                        } catch {
                          return null;
                        }
                      })()}
                    </View>
                  ) : null}
                  <Text style={styles.order}>ترتیب نمایش: {a.sortOrder ?? 0}</Text>
                </View>
                <View style={styles.actions}>
                  <Pressable style={styles.iconBtn} onPress={() => openEdit(a)}>
                    <Ionicons name="create-outline" size={18} color={colors.primary} />
                  </Pressable>
                  <Pressable style={styles.iconBtn} onPress={() => remove(a.id)}>
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.overlay}>
          <Pressable style={styles.backdrop} onPress={() => setModalVisible(false)} />
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{editing ? "ویرایش ویژگی" : "افزودن ویژگی"}</Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>

            <Controller
              control={form.control}
              name="name"
              rules={{ required: "نام ویژگی الزامی است" }}
              render={({ field: { onChange, value }, fieldState: { error: err } }) => (
                <View style={styles.field}>
                  <View style={[styles.inputWrap, err && styles.inputWrapError]}>
                    <TextInput style={styles.input} placeholder="نام ویژگی" value={value} onChangeText={onChange} />
                  </View>
                  {err ? <Text style={styles.errorText}>{err.message}</Text> : null}
                </View>
              )}
            />

            <Controller
              control={form.control}
              name="type"
              render={({ field: { onChange, value } }) => (
                <View style={styles.field}>
                  <View style={styles.typeRow}>
                    {TYPES.map((t) => (
                      <Pressable
                        key={t}
                        style={[styles.typeChip, value === t && styles.typeChipActive]}
                        onPress={() => onChange(t)}
                      >
                        <Text style={[styles.typeText, value === t && styles.typeTextActive]}>
                          {TYPE_LABELS[t]}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}
            />

            {selectedType === "select" ? (
              <Controller
                control={form.control}
                name="options"
                render={({ field: { onChange, value } }) => (
                  <View style={styles.field}>
                    <View style={styles.inputWrap}>
                      <TextInput
                        style={styles.input}
                        placeholder="قرمز، آبی، سبز"
                        value={value}
                        onChangeText={onChange}
                      />
                    </View>
                  </View>
                )}
              />
            ) : null}

            <View style={styles.row}>
              <Controller
                control={form.control}
                name="sortOrder"
                render={({ field: { onChange, value } }) => (
                  <View style={[styles.field, { flex: 1 }]}>
                    <View style={styles.inputWrap}>
                      <TextInput
                        style={styles.input}
                        placeholder="ترتیب"
                        value={value}
                        onChangeText={onChange}
                        keyboardType="number-pad"
                      />
                    </View>
                  </View>
                )}
              />
              <Controller
                control={form.control}
                name="isRequired"
                render={({ field: { onChange, value } }) => (
                  <Pressable
                    style={[styles.field, styles.reqToggle, value && styles.reqToggleOn]}
                    onPress={() => onChange(!value)}
                  >
                    <Ionicons name={value ? "checkbox" : "square-outline"} size={20} color={value ? "#0b0b12" : colors.muted} />
                    <Text style={[styles.reqText, value && { color: "#0b0b12" }]}>اجباری</Text>
                  </Pressable>
                )}
              />
            </View>

            <PrimaryButton label="ذخیره" onPress={onSubmit} loading={saving} disabled={saving} style={{ flex: 1 }} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  toolbar: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignSelf: "flex-start",
  },
  addText: { color: "#0b0b12", fontWeight: "800", fontSize: 13 },
  content: { padding: spacing.lg, paddingBottom: 100 },
  empty: { color: colors.muted, textAlign: "center", paddingVertical: spacing.xl, fontSize: 13 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.xxl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.md,
    ...shadow.card,
  },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  name: { fontSize: 14, fontWeight: "800" },
  optRow: { flexDirection: "row", gap: 6, marginTop: 6, flexWrap: "wrap" },
  order: { color: colors.muted, fontSize: 11, marginTop: 6 },
  actions: { gap: spacing.sm },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.surface2,
    alignItems: "center",
    justifyContent: "center",
  },
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    padding: spacing.lg,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    alignSelf: "center",
    marginBottom: spacing.md,
  },
  sheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.md },
  sheetTitle: { fontSize: 18, fontWeight: "800" },
  field: { marginBottom: spacing.md },
  inputWrap: {
    backgroundColor: colors.surface2,
    borderRadius: radius.xl,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: { paddingVertical: 13, fontSize: 14 },
  inputWrapError: { borderColor: colors.danger },
  errorText: { color: colors.danger, fontSize: 11, fontWeight: "600", marginTop: 4 },
  typeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  typeChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.lg,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  typeTextActive: { color: "#0b0b12" },
  row: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  reqToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.surface2,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  reqToggleOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  reqText: { color: colors.muted, fontSize: 13, fontWeight: "700" },
  saveBtn: { borderRadius: radius.xl, overflow: "hidden", ...shadow.tint },
  saveGradient: { paddingVertical: 15, alignItems: "center", justifyContent: "center" },
  saveText: { color: "#0b0b12", fontWeight: "800", fontSize: 15 },
});