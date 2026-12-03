import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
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

import { createBrand, getBrand, updateBrand } from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { ImagePickerField } from "../components/ImagePickerField";
import { PrimaryButton } from "../components/PrimaryButton";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function BrandFormScreen() {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const params = useRoute().params as { id?: string } | undefined;
  const id = params?.id;
  const isEdit = !!id;

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [logo, setLogo] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit || !id) return;
    (async () => {
      try {
        const b: any = await getBrand(id);
        setName(b?.name ?? "");
        setSlug(b?.slug ?? "");
        setDescription(b?.description ?? "");
        setIsActive(b?.isActive ?? true);
        setLogo(b?.logo ?? b?.imageUrl ?? null);
      } catch (e) {
        notifyError(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  const pickLogo = async () => {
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
      if (asset.base64) {
        setLogo(`data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}`);
      } else {
        setLogo(asset.uri);
      }
    } catch (e) {
      notifyError(e);
    }
  };

  const save = async () => {
    if (!name.trim()) {
      toast.error("نام برند را وارد کنید");
      return;
    }
    setSaving(true);
    try {
      const payload: any = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        description: description.trim() || null,
        logo: logo ?? undefined,
        isActive,
      };
      if (isEdit && id) await updateBrand(id, payload);
      else await createBrand(payload);
      toast.success(isEdit ? "برند به‌روزرسانی شد" : "برند ساخته شد");
      navigation.goBack();
    } catch (e) {
      notifyError(e);
    } finally {
      setSaving(false);
    }
  };

  const preview = logo;

  if (loading) {
    return (
      <View style={styles.screen}>
        <AdminHeader title={isEdit ? "ویرایش برند" : "برند جدید"} subtitle="در حال بارگذاری" icon="business" showBack />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AdminHeader title={isEdit ? "ویرایش برند" : "برند جدید"} subtitle="اطلاعات برند" icon="business" showBack />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <ImagePickerField imageUri={preview} onPress={pickLogo} label="افزودن لوگوی برند" hint="JPG یا PNG – اختیاری" style={styles.imagePicker} />

          <View style={styles.field}>
            <Text style={styles.label}>نام برند</Text>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="مثلاً سامسونگ" value={name} onChangeText={setName} />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>نامک (Slug) اختیاری</Text>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="samsung" value={slug} onChangeText={setSlug} autoCapitalize="none" />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>توضیحات (اختیاری)</Text>
            <View style={[styles.inputWrap, styles.multilineWrap]}>
              <TextInput style={[styles.input, styles.multiline]} placeholder="توضیحات اختیاری" value={description} onChangeText={setDescription} multiline />
            </View>
          </View>

          <Pressable style={styles.toggleRow} onPress={() => setIsActive((v) => !v)}>
            <View style={styles.toggleTextWrap}>
              <Text style={styles.label}>نمایش در فروشگاه</Text>
              <Text style={styles.toggleSub}>{isActive ? "این برند فعال است" : "این برند غیرفعال است"}</Text>
            </View>
            <View style={[styles.switch, isActive && styles.switchOn]}>
              <View style={[styles.switchKnob, isActive && { transform: [{ translateX: 20 }] }]} />
            </View>
          </Pressable>

          <PrimaryButton label={isEdit ? "ذخیره تغییرات" : "افزودن برند"} onPress={save} loading={saving} disabled={saving} style={{ marginTop: spacing.md }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    content: { padding: spacing.lg, paddingBottom: 120 },
    pressed: { opacity: 0.85, transform: [{ scale: 0.995 }] },

    imagePicker: { height: 176, borderRadius: radius.xxl, overflow: "hidden", marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, ...shadow.card },
    preview: { width: "100%", height: "100%" },
    placeholder: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4 },
    placeholderIcon: { width: 52, height: 52, borderRadius: radius.lg, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,45,111,0.14)", borderWidth: 1, borderColor: "rgba(255,45,111,0.25)", marginBottom: 4 },
    placeholderTitle: { color: colors.fg, fontSize: 13, fontWeight: "800" },
    placeholderHint: { color: colors.muted, fontSize: 10.5, fontWeight: "600" },
    editOverlay: { position: "absolute", bottom: 10, right: 10, flexDirection: "row-reverse", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.full, backgroundColor: colors.accent },
    editOverlayText: { color: "#0b0b12", fontSize: 10.5, fontWeight: "900" },

    field: { marginBottom: spacing.md },
    label: { color: colors.fgSoft, fontSize: 12, fontWeight: "700", marginBottom: 6 },
    inputWrap: { backgroundColor: colors.surface2, borderRadius: radius.xl, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border },
    input: { paddingVertical: 13, fontSize: 13.5, color: colors.fg },
    multilineWrap: { paddingTop: 2 },
    multiline: { height: 84, textAlignVertical: "top" },

    toggleRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.md },
    toggleTextWrap: { flex: 1 },
    toggleSub: { color: colors.muted, fontSize: 11.5, marginTop: 2 },
    switch: { width: 44, height: 26, borderRadius: 13, backgroundColor: colors.surface2, justifyContent: "center", paddingHorizontal: 3 },
    switchOn: { backgroundColor: colors.primary },
    switchKnob: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff" },

    primaryWrap: { borderRadius: radius.xl, overflow: "hidden", ...shadow.tint, marginTop: spacing.md },
    primaryBtn: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 14, paddingHorizontal: spacing.lg },
    primaryText: { color: "#0b0b12", fontSize: 13.5, fontWeight: "900" },
  });
