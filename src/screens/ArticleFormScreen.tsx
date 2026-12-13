import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useNavigation, usePreventRemove, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import {
  createArticle,
  getArticle,
  imageFormData,
  updateArticle,
  uploadArticleImage,
  resolveImage,
} from "../api/client";
import type { Article } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ArticleFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  const params = (route.params ?? {}) as { id?: string };
  const isEdit = !!params.id;
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [coverImage, setCoverImage] = useState("");
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  const initialRef = useRef({
    title: "",
    slug: "",
    authorName: "",
    status: "draft" as "draft" | "published",
    coverImage: "",
    excerpt: "",
    content: "",
    metaTitle: "",
    metaDescription: "",
  });
  const [leaving, setLeaving] = useState(false);

  const dirty =
    title !== initialRef.current.title ||
    slug !== initialRef.current.slug ||
    authorName !== initialRef.current.authorName ||
    status !== initialRef.current.status ||
    coverImage !== initialRef.current.coverImage ||
    excerpt !== initialRef.current.excerpt ||
    content !== initialRef.current.content ||
    metaTitle !== initialRef.current.metaTitle ||
    metaDescription !== initialRef.current.metaDescription;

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
    if (!isEdit) return;
    (async () => {
      setLoading(true);
      try {
        const article = await getArticle(params.id!);
        if (!article) {
          setNotFound(true);
          return;
        }
        setTitle(article.title);
        setSlug(article.slug ?? "");
        setAuthorName(article.authorName ?? "");
        setStatus(article.status);
        setCoverImage(article.coverImage ?? "");
        setCoverPreview(article.coverImage ?? null);
        setExcerpt(article.excerpt ?? "");
        setContent(article.content ?? "");
        setMetaTitle(article.metaTitle ?? "");
        setMetaDescription(article.metaDescription ?? "");
        initialRef.current = {
          title: article.title,
          slug: article.slug ?? "",
          authorName: article.authorName ?? "",
          status: article.status,
          coverImage: article.coverImage ?? "",
          excerpt: article.excerpt ?? "",
          content: article.content ?? "",
          metaTitle: article.metaTitle ?? "",
          metaDescription: article.metaDescription ?? "",
        };
      } catch (error) {
        notifyError(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [isEdit, params.id]);

  const pickCover = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setUploading(true);
      try {
        const form = imageFormData({
          uri: asset.uri,
          fileName: asset.fileName ?? "cover.jpg",
          mimeType: asset.mimeType ?? "image/jpeg",
          file: (asset as { file?: File }).file ?? null,
        });
        const res = await uploadArticleImage(form);
        const url = res.imageUrl;
        setCoverImage(url);
        setCoverPreview(url);
        toast.success("تصویر کاور آپلود شد");
      } catch (error) {
        notifyError(error);
      } finally {
        setUploading(false);
      }
    } catch (error) {
      notifyError(error);
    }
  };

  const removeCover = () => {
    setCoverImage("");
    setCoverPreview(null);
  };

  const save = async () => {
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle) {
      toast.error("عنوان مقاله را بنویسید");
      return;
    }
    if (!trimmedContent) {
      toast.error("محتوای مقاله را بنویسید");
      return;
    }

    const payload: Record<string, unknown> = {
      title: trimmedTitle,
      content: trimmedContent,
      status,
    };
    if (slug.trim()) payload.slug = slug.trim();
    if (authorName.trim()) payload.authorName = authorName.trim();
    if (coverImage.trim()) payload.coverImage = coverImage.trim();
    else if (isEdit) payload.coverImage = null;
    if (excerpt.trim()) payload.excerpt = excerpt.trim();
    if (metaTitle.trim()) payload.metaTitle = metaTitle.trim();
    if (metaDescription.trim()) payload.metaDescription = metaDescription.trim();

    setSaving(true);
    try {
      if (isEdit) {
        await updateArticle(params.id!, payload);
        toast.success("مقاله به‌روزرسانی شد");
      } else {
        await createArticle(payload);
        toast.success("مقاله ساخته شد");
      }
      setLeaving(true);
    } catch (error) {
      notifyError(error);
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <AdminHeader
      title={isEdit ? "ویرایش مقاله" : "مقالهٔ جدید"}
      subtitle={isEdit ? "ویرایش محتوا و سئو" : "افزودن مقاله به فروشگاه"}
      icon="document-text" showBack
    />
  );

  if (loading) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>در حال دریافت مقاله…</Text>
        </View>
      </View>
    );
  }

  if (notFound) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.loadingBox}>
          <Ionicons name="alert-circle-outline" size={26} color={colors.danger} />
          <Text style={styles.loadingText}>مقاله پیدا نشد.</Text>
        </View>
      </View>
    );
  }

  const preview = coverPreview ? resolveImage(coverPreview) : null;

  return (
    <View style={styles.screen}>
      {header}
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        pointerEvents={saving ? "none" : "auto"}
      >
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="document-text-outline" size={16} color={colors.violet} />
            <Text style={styles.sectionTitle}>اطلاعات مقاله</Text>
          </View>

          <Text style={styles.label}>عنوان مقاله</Text>
          <TextInput
            style={styles.input}
            placeholder="عنوان مقاله را بنویسید"
            value={title}
            onChangeText={setTitle}
          />

          <View style={styles.twoColumns}>
            <View style={styles.column}>
              <Text style={styles.label}>نامک (Slug)</Text>
              <TextInput
                style={styles.input}
                placeholder="خالی = خودکار"
                value={slug}
                onChangeText={setSlug}
                autoCapitalize="none"
              />
            </View>
            <View style={styles.column}>
              <Text style={styles.label}>نویسنده</Text>
              <TextInput
                style={styles.input}
                placeholder="نام نویسنده"
                value={authorName}
                onChangeText={setAuthorName}
              />
            </View>
          </View>

          <Text style={styles.label}>وضعیت انتشار</Text>
          <View style={styles.statusRow}>
            {(["draft", "published"] as const).map((key) => {
              const active = status === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setStatus(key)}
                  style={[styles.statusOption, active && styles.statusOptionActive]}
                >
                  <Ionicons
                    name={key === "published" ? "checkmark-circle" : "create-outline"}
                    size={15}
                    color={active ? colors.success : colors.muted}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      active && { color: colors.success },
                    ]}
                  >
                    {key === "published" ? "منتشرشده" : "پیش‌نویس"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="image-outline" size={16} color={colors.secondary} />
            <Text style={styles.sectionTitle}>تصویر کاور</Text>
          </View>

          {preview ? (
            <View style={styles.coverPreviewWrap}>
              <Image source={{ uri: preview }} style={styles.coverPreview} />
              <Pressable
                style={styles.removeCoverBtn}
                onPress={removeCover}
                accessibilityLabel="حذف تصویر کاور"
              >
                <Ionicons name="close" size={16} color="#fff" />
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={styles.coverPicker}
              onPress={pickCover}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <>
                  <Ionicons name="cloud-upload-outline" size={22} color={colors.muted} />
                  <Text style={styles.coverPickerText}>انتخاب تصویر کاور</Text>
                  <Text style={styles.coverPickerHint}>JPG, PNG, WEBP</Text>
                </>
              )}
            </Pressable>
          )}
          {coverImage ? (
            <Text style={styles.hint} numberOfLines={1}>
              {coverImage}
            </Text>
          ) : null}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="text-outline" size={16} color={colors.info} />
            <Text style={styles.sectionTitle}>محتوا</Text>
          </View>

          <Text style={styles.label}>خلاصه مقاله</Text>
          <TextInput
            style={styles.textArea}
            placeholder="خلاصهٔ کوتاه برای کارت مقاله"
            value={excerpt}
            onChangeText={setExcerpt}
            multiline
          />

          <Text style={styles.label}>متن کامل مقاله</Text>
          <TextInput
            style={[styles.textArea, { minHeight: 160 }]}
            placeholder="متن کامل مقاله را بنویسید…"
            value={content}
            onChangeText={setContent}
            multiline
          />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="search-outline" size={16} color={colors.violet} />
            <Text style={styles.sectionTitle}>سئو (اختیاری)</Text>
          </View>

          <Text style={styles.label}>عنوان سئو (Meta Title)</Text>
          <TextInput
            style={styles.input}
            placeholder="خالی بگذارید تا از عنوان مقاله استفاده شود"
            value={metaTitle}
            onChangeText={setMetaTitle}
          />

          <Text style={styles.label}>توضیح سئو (Meta Description)</Text>
          <TextInput
            style={styles.textArea}
            placeholder="توضیح کوتاه برای نتایج جستجو"
            value={metaDescription}
            onChangeText={setMetaDescription}
            multiline
          />
        </View>

        <View style={styles.submitRow}>
          <Pressable
            style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
            onPress={() => {
              if (dirty) {
                confirmExit();
              } else {
                navigation.goBack();
              }
            }}
            disabled={saving}
          >
            <Text style={styles.cancelText}>انصراف</Text>
          </Pressable>
          <PrimaryButton label={isEdit ? "ذخیره تغییرات" : "ساخت مقاله"} onPress={save} loading={saving} disabled={saving || uploading} icon="checkmark" style={{ flex: 2 }} />
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { padding: spacing.lg, paddingBottom: 110, gap: spacing.md },
    pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
    loadingBox: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.sm },
    loadingText: { color: colors.muted, fontSize: 12.5, fontWeight: "600" },

    section: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      ...shadow.card,
    },
    sectionHead: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 6,
      marginBottom: spacing.xs,
    },
    sectionTitle: { color: colors.fg, fontSize: 13.5, fontWeight: "800" },

    label: {
      color: colors.muted,
      fontSize: 11.5,
      fontWeight: "700",
      textAlign: "right",
      marginTop: spacing.sm,
      marginBottom: 6,
    },
    input: {
      minHeight: 46,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      paddingHorizontal: 12,
      color: colors.fg,
      fontFamily: "Vazirmatn_400Regular",
      fontSize: 13,
      textAlign: "right",
    },
    textArea: {
      minHeight: 84,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: colors.fg,
      fontFamily: "Vazirmatn_400Regular",
      fontSize: 13,
      textAlign: "right",
      textAlignVertical: "top",
    },
    hint: {
      color: colors.mutedSoft,
      fontSize: 10.5,
      lineHeight: 16,
      marginTop: 5,
      textAlign: "right",
    },

    twoColumns: { flexDirection: "row-reverse", gap: spacing.sm },
    column: { flex: 1 },

    statusRow: { flexDirection: "row-reverse", gap: 6 },
    statusOption: {
      flex: 1,
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingVertical: 9,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
    },
    statusOptionActive: {
      backgroundColor: colors.successBg,
      borderColor: colors.success,
    },
    statusText: { color: colors.muted, fontSize: 11.5, fontWeight: "700" },

    coverPreviewWrap: {
      position: "relative",
      borderRadius: radius.lg,
      overflow: "hidden",
    },
    coverPreview: {
      width: "100%",
      height: 150,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
    },
    removeCoverBtn: {
      position: "absolute",
      top: 8,
      left: 8,
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: "rgba(0,0,0,0.55)",
      alignItems: "center",
      justifyContent: "center",
    },
    coverPicker: {
      minHeight: 110,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      padding: spacing.md,
    },
    coverPickerText: { color: colors.fg, fontSize: 12, fontWeight: "700" },
    coverPickerHint: { color: colors.mutedSoft, fontSize: 10 },

    submitRow: { flexDirection: "row-reverse", gap: spacing.sm, marginTop: spacing.xs },
    cancelBtn: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 13,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    cancelText: { color: colors.muted, fontSize: 12.5, fontWeight: "800" },
  });
