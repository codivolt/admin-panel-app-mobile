import { Ionicons } from "@expo/vector-icons";
import { useNavigation, usePreventRemove, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";

import {
  createDeliveryMethod,
  getDeliveryMethod,
  updateDeliveryMethod,
  type DeliveryPayload,
} from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { Badge } from "../components/Badge";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { formatPrice, toFaDigits } from "../utils/format";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

function digitsOnly(input: string): string {
  return input
    .replace(/[۰-۹]/g, (digit) => String(FA_DIGITS.indexOf(digit)))
    .replace(/[^0-9]/g, "");
}

export function DeliveryFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  const params = (route.params ?? {}) as { id?: string };
  const isEdit = !!params.id;
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [meta, setMeta] = useState<{
    isActive: boolean;
    createdAt?: string;
  } | null>(null);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  const initialRef = useRef({
    name: "",
    price: "",
    description: "",
    isActive: true,
  });
  const [leaving, setLeaving] = useState(false);

  const dirty =
    name !== initialRef.current.name ||
    price !== initialRef.current.price ||
    description !== initialRef.current.description ||
    isActive !== initialRef.current.isActive;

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
        const method = await getDeliveryMethod(params.id!);
        setName(method.name);
        setPrice(String(Math.round(Number(method.price) || 0)));
        setDescription(method.description ?? "");
        setIsActive(method.isActive);
        initialRef.current = {
          name: method.name,
          price: String(Math.round(Number(method.price) || 0)),
          description: method.description ?? "",
          isActive: method.isActive,
        };
        setMeta({ isActive: method.isActive, createdAt: method.createdAt });
      } catch (error) {
        notifyError(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [isEdit, params.id]);

  const save = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("نام روش ارسال را بنویسید");
      return;
    }
    if (trimmedName.length > 100) {
      toast.error("نام روش ارسال حداکثر ۱۰۰ کاراکتر است");
      return;
    }
    const numericPrice = Number(price);
    if (!numericPrice || numericPrice <= 0) {
      toast.error("هزینهٔ ارسال باید بزرگ‌تر از صفر باشد");
      return;
    }

    const payload: DeliveryPayload = {
      name: trimmedName,
      price: numericPrice,
      description: description.trim() || null,
      isActive,
    };

    setSaving(true);
    try {
      if (isEdit) {
        await updateDeliveryMethod(params.id!, payload);
        toast.success("روش ارسال به‌روزرسانی شد");
      } else {
        await createDeliveryMethod(payload);
        toast.success("روش ارسال ساخته شد");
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
      title={isEdit ? "ویرایش روش ارسال" : "روش ارسال جدید"}
      subtitle={isEdit ? "ویرایش نام، هزینه و وضعیت" : "افزودن روش ارسال به فروشگاه"}
      icon="car" showBack
    />
  );

  if (loading) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>در حال دریافت روش ارسال…</Text>
        </View>
      </View>
    );
  }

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
        {meta ? (
          <View style={styles.summaryCard}>
            <View style={styles.summaryTop}>
              <Text style={styles.summaryName}>{name || "روش ارسال"}</Text>
              <Badge
                label={isActive ? "فعال" : "غیرفعال"}
                color={isActive ? "success" : "muted"}
              />
            </View>
            <View style={styles.summaryChips}>
              <View style={styles.summaryChip}>
                <Ionicons name="cash-outline" size={11} color={colors.success} />
                <Text style={styles.summaryChipText}>
                  {price ? `${formatPrice(Number(price))} تومان` : "بدون هزینه"}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="car-outline" size={16} color={colors.secondary} />
            <Text style={styles.sectionTitle}>اطلاعات روش ارسال</Text>
          </View>

          <Text style={styles.label}>نام روش ارسال</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="pricetag-outline" size={18} color={colors.muted} />
            <TextInput
              style={styles.input}
              placeholder="مثلاً پست پیشتاز"
              value={name}
              onChangeText={setName}
              maxLength={100}
            />
          </View>

          <Text style={styles.label}>هزینهٔ ارسال (تومان)</Text>
          <TextInput
            style={styles.numericInput}
            placeholder="مثلاً 50000"
            value={price}
            onChangeText={(text) => setPrice(digitsOnly(text))}
            keyboardType="numeric"
          />
          {price ? (
            <Text style={styles.hint}>
              {formatPrice(Number(price))} تومان به مبلغ سفارش اضافه می‌شود.
            </Text>
          ) : null}

          <Text style={styles.label}>توضیحات</Text>
          <TextInput
            style={styles.textArea}
            placeholder="مثلاً تحویل ۲ تا ۳ روز کاری…"
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={1000}
          />
          <Text style={styles.hint}>
            {toFaDigits(description.length)} از {toFaDigits(1000)} کاراکتر
          </Text>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="toggle-outline" size={16} color={colors.violet} />
            <Text style={styles.sectionTitle}>وضعیت</Text>
          </View>
          <View style={styles.switchRow}>
            <View style={styles.switchTextBlock}>
              <Text style={styles.switchTitle}>این روش فعال باشد</Text>
              <Text style={styles.switchHint}>
                روش‌های غیرفعال در صفحهٔ چک‌اوت نمایش داده نمی‌شوند.
              </Text>
            </View>
            <Switch
              value={isActive}
              onValueChange={setIsActive}
              trackColor={{ true: colors.primary, false: colors.surface2 }}
              thumbColor={isActive ? "#FAFAFF" : colors.mutedSoft}
            />
          </View>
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
          <PrimaryButton label={isEdit ? "ذخیره تغییرات" : "ساخت روش ارسال"} onPress={save} loading={saving} disabled={saving} icon="checkmark" style={{ flex: 2 }} />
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

    summaryCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      ...shadow.card,
    },
    summaryTop: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
    },
    summaryName: { flex: 1, color: colors.fg, fontSize: 14, fontWeight: "800", textAlign: "right" },
    summaryChips: { flexDirection: "row-reverse", gap: 6, marginTop: spacing.sm },
    summaryChip: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: radius.md,
      backgroundColor: colors.surface2,
    },
    summaryChipText: { color: colors.fgSoft, fontSize: 10.5, fontWeight: "700" },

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
    inputWrap: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 8,
      minHeight: 46,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      paddingHorizontal: 12,
    },
    input: { flex: 1, paddingVertical: 0, fontSize: 13 },
    numericInput: {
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
      padding: spacing.sm,
      color: colors.fg,
      fontFamily: "Vazirmatn_400Regular",
      fontSize: 12.5,
      textAlignVertical: "top",
      textAlign: "right",
    },
    hint: {
      color: colors.mutedSoft,
      fontSize: 10.5,
      lineHeight: 16,
      marginTop: 5,
      textAlign: "right",
    },

    switchRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.md,
      marginTop: spacing.sm,
    },
    switchTextBlock: { flex: 1 },
    switchTitle: { color: colors.fg, fontSize: 12.5, fontWeight: "800", textAlign: "right" },
    switchHint: {
      color: colors.mutedSoft,
      fontSize: 10.5,
      lineHeight: 16,
      marginTop: 2,
      textAlign: "right",
    },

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
