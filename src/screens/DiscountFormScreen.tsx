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
  createDiscount,
  getDiscount,
  updateDiscount,
  type DiscountPayload,
} from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { Badge } from "../components/Badge";
import { JalaliDateField } from "../components/JalaliDateField";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { DISCOUNT_STATUS_META, discountUsageText } from "../utils/discounts";
import { formatPrice, toFaDigits } from "../utils/format";
import { formatJalaliDate } from "../utils/jalali";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

function digitsOnly(input: string): string {
  return input
    .replace(/[۰-۹]/g, (digit) => String(FA_DIGITS.indexOf(digit)))
    .replace(/[^0-9]/g, "");
}

function amountHint(value: string, suffix = "تومان"): string | undefined {
  if (!value) return undefined;
  return `${formatPrice(Number(value))} ${suffix}`;
}

const TYPE_OPTIONS = [
  { key: "percent" as const, label: "درصدی" },
  { key: "fixed" as const, label: "مبلغ ثابت" },
];

export function DiscountFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  const params = (route.params ?? {}) as { id?: string };
  const isEdit = !!params.id;
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("");
  const [minOrderAmount, setMinOrderAmount] = useState("");
  const [maxDiscountAmount, setMaxDiscountAmount] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [usageLimitPerUser, setUsageLimitPerUser] = useState("1");
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);

  const initialRef = useRef({
    code: "",
    description: "",
    type: "percent" as "percent" | "fixed",
    value: "",
    minOrderAmount: "",
    maxDiscountAmount: "",
    usageLimit: "",
    usageLimitPerUser: "1",
    expiresAt: "",
    isActive: true,
  });
  const [leaving, setLeaving] = useState(false);

  const dirty =
    code !== initialRef.current.code ||
    description !== initialRef.current.description ||
    type !== initialRef.current.type ||
    value !== initialRef.current.value ||
    minOrderAmount !== initialRef.current.minOrderAmount ||
    maxDiscountAmount !== initialRef.current.maxDiscountAmount ||
    usageLimit !== initialRef.current.usageLimit ||
    usageLimitPerUser !== initialRef.current.usageLimitPerUser ||
    expiresAt !== initialRef.current.expiresAt ||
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

  const [meta, setMeta] = useState<{
    code: string;
    status: string;
    usedCount: number;
    usageLimit?: number | null;
    createdAt?: string;
  } | null>(null);

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      setLoading(true);
      try {
        const discount = await getDiscount(params.id!);
        setCode(discount.code);
        setDescription(discount.description ?? "");
        setType(discount.type);
        setValue(String(discount.value));
        setMinOrderAmount(
          discount.minOrderAmount ? String(discount.minOrderAmount) : "",
        );
        setMaxDiscountAmount(
          discount.maxDiscountAmount ? String(discount.maxDiscountAmount) : "",
        );
        setUsageLimit(discount.usageLimit ? String(discount.usageLimit) : "");
        setUsageLimitPerUser(String(discount.usageLimitPerUser ?? 1));
        setExpiresAt(discount.expiresAt ?? "");
        setIsActive(discount.isActive);
        initialRef.current = {
          code: discount.code,
          description: discount.description ?? "",
          type: discount.type,
          value: String(discount.value),
          minOrderAmount: discount.minOrderAmount
            ? String(discount.minOrderAmount)
            : "",
          maxDiscountAmount: discount.maxDiscountAmount
            ? String(discount.maxDiscountAmount)
            : "",
          usageLimit: discount.usageLimit ? String(discount.usageLimit) : "",
          usageLimitPerUser: String(discount.usageLimitPerUser ?? 1),
          expiresAt: discount.expiresAt ?? "",
          isActive: discount.isActive,
        };
        setMeta({
          code: discount.code,
          status: discount.status,
          usedCount: discount.usedCount,
          usageLimit: discount.usageLimit,
          createdAt: discount.createdAt,
        });
      } catch (error) {
        notifyError(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [isEdit, params.id]);

  const save = async () => {
    const trimmedCode = code.trim().toUpperCase();
    if (!trimmedCode) {
      toast.error("کد تخفیف را بنویسید");
      return;
    }
    if (!/^[A-Z0-9]{1,50}$/.test(trimmedCode)) {
      toast.error("کد فقط می‌تواند حروف بزرگ انگلیسی و عدد باشد");
      return;
    }
    const numericValue = Number(value);
    if (!numericValue || numericValue < 1) {
      toast.error("مقدار تخفیف باید بزرگ‌تر از صفر باشد");
      return;
    }
    if (type === "percent" && numericValue > 100) {
      toast.error("درصد تخفیف نمی‌تواند بیشتر از ۱۰۰ باشد");
      return;
    }
    const perUser = Number(usageLimitPerUser || "1");
    if (!perUser || perUser < 1) {
      toast.error("محدودیت استفاده برای هر کاربر باید حداقل ۱ باشد");
      return;
    }

    const payload: DiscountPayload = {
      description: description.trim() || undefined,
      type,
      value: numericValue,
      minOrderAmount: minOrderAmount ? Number(minOrderAmount) : undefined,
      maxDiscountAmount:
        type === "percent" && maxDiscountAmount
          ? Number(maxDiscountAmount)
          : undefined,
      usageLimit: usageLimit ? Number(usageLimit) : undefined,
      usageLimitPerUser: perUser,
      expiresAt: expiresAt || undefined,
      isActive,
    };

    setSaving(true);
    try {
      if (isEdit) {
        await updateDiscount(params.id!, payload);
        toast.success("کد تخفیف به‌روزرسانی شد");
      } else {
        await createDiscount({ ...payload, code: trimmedCode });
        toast.success("کد تخفیف ساخته شد");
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
      title={isEdit ? "ویرایش کد تخفیف" : "کد تخفیف جدید"}
      subtitle={isEdit ? "تغییر شرایط و وضعیت کد" : "ساخت کد تخفیف فروشگاه"}
      icon="pricetag" showBack
    />
  );

  if (loading) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>در حال دریافت کد تخفیف…</Text>
        </View>
      </View>
    );
  }

  const statusMeta = meta
    ? DISCOUNT_STATUS_META[meta.status] ?? {
        label: meta.status,
        badge: "muted" as const,
      }
    : null;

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
              <Text style={styles.summaryCode}>{meta.code}</Text>
              {statusMeta ? (
                <Badge label={statusMeta.label} color={statusMeta.badge} />
              ) : null}
            </View>
            <View style={styles.summaryChips}>
              <View style={styles.summaryChip}>
                <Ionicons name="people-outline" size={11} color={colors.secondary} />
                <Text style={styles.summaryChipText}>
                  {discountUsageText({
                    usedCount: meta.usedCount,
                    usageLimit: meta.usageLimit,
                  } as any)}
                </Text>
              </View>
              <View style={styles.summaryChip}>
                <Ionicons name="calendar-outline" size={11} color={colors.muted} />
                <Text style={styles.summaryChipText}>
                  {formatJalaliDate(expiresAt)}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="pricetag-outline" size={16} color={colors.accent} />
            <Text style={styles.sectionTitle}>اطلاعات کد</Text>
          </View>

          <Text style={styles.label}>کد تخفیف</Text>
          <View
            style={[
              styles.inputWrap,
              isEdit && { backgroundColor: colors.surface2, opacity: 0.7 },
            ]}
          >
            <Ionicons name="keypad-outline" size={18} color={colors.muted} />
            <TextInput
              style={styles.input}
              placeholder="مثال: SAVE20"
              value={code}
              onChangeText={(text) =>
                setCode(
                  text
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "")
                    .slice(0, 50),
                )
              }
              editable={!isEdit}
              autoCapitalize="characters"
            />
          </View>
          <Text style={styles.hint}>
            فقط حروف بزرگ انگلیسی و عدد؛ بعد از ساخت قابل تغییر نیست.
          </Text>

          <Text style={styles.label}>توضیحات</Text>
          <TextInput
            style={styles.textArea}
            placeholder="توضیح کوتاه دربارهٔ این کد…"
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={500}
          />

          <Text style={styles.label}>نوع تخفیف</Text>
          <View style={styles.optionGrid}>
            {TYPE_OPTIONS.map((option) => {
              const active = type === option.key;
              return (
                <Pressable
                  key={option.key}
                  onPress={() => setType(option.key)}
                  style={[
                    styles.option,
                    active && {
                      backgroundColor: colors.accentSoft,
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  <Ionicons
                    name={option.key === "percent" ? "pricetag-outline" : "cash-outline"}
                    size={14}
                    color={active ? colors.accent : colors.muted}
                  />
                  <Text
                    style={[styles.optionText, active && { color: colors.accent }]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>
            مقدار تخفیف {type === "percent" ? "(درصد)" : "(تومان)"}
          </Text>
          <TextInput
            style={styles.numericInput}
            placeholder={type === "percent" ? "مثال: 20" : "مثال: 50000"}
            value={value}
            onChangeText={(text) => setValue(digitsOnly(text))}
            keyboardType="numeric"
          />
          {type === "percent" && value ? (
            <Text style={styles.hint}>
              روی سبد خرید {toFaDigits(value)}٪ تخفیف اعمال می‌شود.
            </Text>
          ) : null}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="options-outline" size={16} color={colors.secondary} />
            <Text style={styles.sectionTitle}>شرایط استفاده</Text>
          </View>

          <Text style={styles.label}>حداقل مبلغ سفارش (تومان)</Text>
          <TextInput
            style={styles.numericInput}
            placeholder="بدون حداقل"
            value={minOrderAmount}
            onChangeText={(text) => setMinOrderAmount(digitsOnly(text))}
            keyboardType="numeric"
          />
          {amountHint(minOrderAmount) ? (
            <Text style={styles.hint}>{amountHint(minOrderAmount)}</Text>
          ) : null}

          {type === "percent" ? (
            <>
              <Text style={styles.label}>حداکثر مبلغ تخفیف (تومان)</Text>
              <TextInput
                style={styles.numericInput}
                placeholder="بدون سقف"
                value={maxDiscountAmount}
                onChangeText={(text) => setMaxDiscountAmount(digitsOnly(text))}
                keyboardType="numeric"
              />
              {amountHint(maxDiscountAmount) ? (
                <Text style={styles.hint}>{amountHint(maxDiscountAmount)}</Text>
              ) : null}
            </>
          ) : null}

          <View style={styles.twoColumns}>
            <View style={styles.column}>
              <Text style={styles.label}>محدودیت استفاده کل</Text>
              <TextInput
                style={styles.numericInput}
                placeholder="∞"
                value={usageLimit}
                onChangeText={(text) => setUsageLimit(digitsOnly(text))}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.column}>
              <Text style={styles.label}>محدودیت هر کاربر</Text>
              <TextInput
                style={styles.numericInput}
                placeholder="۱"
                value={usageLimitPerUser}
                onChangeText={(text) => setUsageLimitPerUser(digitsOnly(text))}
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="time-outline" size={16} color={colors.violet} />
            <Text style={styles.sectionTitle}>زمان و وضعیت</Text>
          </View>

          <JalaliDateField
            label="تاریخ انقضا"
            value={expiresAt}
            onChange={setExpiresAt}
            placeholder="بدون انقضا"
            hint="تاریخ انقضای کد تخفیف"
          />
          <Text style={styles.hint}>
            اگر خالی بماند کد تاریخ انقضا ندارد و فقط با وضعیت و محدودیت استفاده
            کنترل می‌شود.
          </Text>

          <View style={styles.switchRow}>
            <View style={styles.switchTextBlock}>
              <Text style={styles.switchTitle}>کد فعال باشد</Text>
              <Text style={styles.switchHint}>
                کدهای غیرفعال در چک‌اوت اعتبارسنجی نمی‌شوند.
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
          <PrimaryButton label={isEdit ? "ذخیره تغییرات" : "ساخت کد"} onPress={save} loading={saving} disabled={saving} icon="checkmark" style={{ flex: 2 }} />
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
    summaryCode: { color: colors.fg, fontSize: 15, fontWeight: "900", letterSpacing: 0.6 },
    summaryChips: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 6, marginTop: spacing.sm },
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
    textArea: {
      minHeight: 74,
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
    hint: {
      color: colors.mutedSoft,
      fontSize: 10.5,
      lineHeight: 16,
      marginTop: 5,
      textAlign: "right",
    },

    optionGrid: { flexDirection: "row-reverse", gap: spacing.sm },
    option: {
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
    optionText: { color: colors.muted, fontSize: 11.5, fontWeight: "800" },

    twoColumns: { flexDirection: "row-reverse", gap: spacing.sm },
    column: { flex: 1 },

    switchRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.md,
      marginTop: spacing.md,
      paddingTop: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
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
