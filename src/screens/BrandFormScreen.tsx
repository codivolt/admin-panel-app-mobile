import * as ImagePicker from "expo-image-picker";
import { useNavigation, usePreventRemove, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { createBrand, getBrand, updateBrand } from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { ImagePickerField } from "../components/ImagePickerField";
import { ToggleRow } from "../components/ToggleRow";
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

  const initialRef = useRef({
    name: "",
    slug: "",
    description: "",
    isActive: true,
    logo: null as string | null,
  });
  const [leaving, setLeaving] = useState(false);

  const dirty =
    name !== initialRef.current.name ||
    slug !== initialRef.current.slug ||
    description !== initialRef.current.description ||
    isActive !== initialRef.current.isActive ||
    logo !== initialRef.current.logo;

  const confirmExit = () => {
    Alert.alert("خروج از فرم", "تغییرات ذخیره‌نشده حذف می‌شود، خارج شوید؟", [
      { text: "ادامه ویرایش", style: "cancel" },
      { text: "خروج", style: "destructive", onPress: () => setLeaving(true) },
    ]);
  };

  usePreventRemove(dirty && !leaving, confirmExit);

  useEffect(() => {
    if (leaving) navigation.pop();
  }, [leaving, navigation]);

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
        initialRef.current = {
          name: b?.name ?? "",
          slug: b?.slug ?? "",
          description: b?.description ?? "",
          isActive: b?.isActive ?? true,
          logo: b?.logo ?? b?.imageUrl ?? null,
        };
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
      setLeaving(true);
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
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} pointerEvents={saving ? "none" : "auto"}>
          <ImagePickerField imageUri={preview} onPress={pickLogo} label="افزودن لوگوی برند" hint="JPG یا PNG – اختیاری" style={styles.imagePicker} />

          <View style={styles.field}>
            <Text style={styles.label}>نام برند *</Text>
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

          <ToggleRow
            label="نمایش در فروشگاه"
            hint={isActive ? "این برند فعال است" : "این برند غیرفعال است"}
            value={isActive}
            onChange={setIsActive}
          />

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

    imagePicker: { height: 176, borderRadius: radius.xxl, overflow: "hidden", marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, ...shadow.card },

    field: { marginBottom: spacing.md },
    label: { color: colors.fgSoft, fontSize: 12, fontWeight: "700", marginBottom: 6 },
    inputWrap: { backgroundColor: colors.surface2, borderRadius: radius.xl, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border },
    input: { paddingVertical: 13, fontSize: 13.5, color: colors.fg },
    multilineWrap: { paddingTop: 2 },
    multiline: { height: 84, textAlignVertical: "top" },
  });
