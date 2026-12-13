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
  createPaymentAccount,
  getPaymentAccount,
  updatePaymentAccount,
  type PaymentAccountPayload,
} from "../api/client";
import type { PaymentAccountType } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { Badge } from "../components/Badge";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { toFaDigits } from "../utils/format";
import {
  PAYMENT_TYPES,
  PAYMENT_TYPE_META,
  groupDigits,
} from "../utils/payments";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

function digitsOnly(input: string): string {
  return input
    .replace(/[۰-۹]/g, (digit) => String(FA_DIGITS.indexOf(digit)))
    .replace(/[^0-9]/g, "");
}

export function PaymentAccountFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  const params = (route.params ?? {}) as { id?: string };
  const isEdit = !!params.id;
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const [name, setName] = useState("");
  const [type, setType] = useState<PaymentAccountType>("card_to_card");
  const [bankName, setBankName] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [sheba, setSheba] = useState("");
  const [cryptoAddress, setCryptoAddress] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  const initialRef = useRef({
    name: "",
    type: "card_to_card" as PaymentAccountType,
    bankName: "",
    accountHolder: "",
    cardNumber: "",
    sheba: "",
    cryptoAddress: "",
    sortOrder: "0",
    isActive: true,
  });
  const [leaving, setLeaving] = useState(false);

  const dirty =
    name !== initialRef.current.name ||
    type !== initialRef.current.type ||
    bankName !== initialRef.current.bankName ||
    accountHolder !== initialRef.current.accountHolder ||
    cardNumber !== initialRef.current.cardNumber ||
    sheba !== initialRef.current.sheba ||
    cryptoAddress !== initialRef.current.cryptoAddress ||
    sortOrder !== initialRef.current.sortOrder ||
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
        const account = await getPaymentAccount(params.id!);
        if (!account) {
          setNotFound(true);
          return;
        }
        setName(account.name);
        setType(account.type);
        setBankName(account.bankName ?? "");
        setAccountHolder(account.accountHolder ?? "");
        setCardNumber(account.cardNumber ?? "");
        setSheba(account.sheba ?? "");
        setCryptoAddress(account.cryptoAddress ?? "");
        setSortOrder(String(account.sortOrder ?? 0));
        setIsActive(account.isActive);
        initialRef.current = {
          name: account.name,
          type: account.type,
          bankName: account.bankName ?? "",
          accountHolder: account.accountHolder ?? "",
          cardNumber: account.cardNumber ?? "",
          sheba: account.sheba ?? "",
          cryptoAddress: account.cryptoAddress ?? "",
          sortOrder: String(account.sortOrder ?? 0),
          isActive: account.isActive,
        };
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
      toast.error("نام روش پرداخت را بنویسید");
      return;
    }
    if (cardNumber && cardNumber.length !== 16) {
      toast.error("شماره کارت باید ۱۶ رقم باشد");
      return;
    }
    if (sheba && !/^IR\d{24}$/.test(sheba)) {
      toast.error("شماره شبا باید با IR شروع شود و ۲۴ رقم داشته باشد");
      return;
    }

    const payload: PaymentAccountPayload = {
      name: trimmedName,
      type,
      bankName: bankName.trim() || null,
      accountHolder: accountHolder.trim() || null,
      cardNumber: cardNumber.trim() || null,
      sheba: sheba.trim().toUpperCase() || null,
      cryptoAddress: cryptoAddress.trim() || null,
      isActive,
      sortOrder: Number(sortOrder) || 0,
    };

    setSaving(true);
    try {
      if (isEdit) {
        await updatePaymentAccount(params.id!, payload);
        toast.success("روش پرداخت به‌روزرسانی شد");
      } else {
        await createPaymentAccount(payload);
        toast.success("روش پرداخت ساخته شد");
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
      title={isEdit ? "ویرایش روش پرداخت" : "روش پرداخت جدید"}
      subtitle={isEdit ? "ویرایش حساب و وضعیت" : "افزودن حساب واریز به فروشگاه"}
      icon="card" showBack
    />
  );

  if (loading) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>در حال دریافت روش پرداخت…</Text>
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
          <Text style={styles.loadingText}>روش پرداخت پیدا نشد.</Text>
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
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="card-outline" size={16} color={colors.success} />
            <Text style={styles.sectionTitle}>اطلاعات روش پرداخت</Text>
          </View>

          <Text style={styles.label}>نام روش پرداخت</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="pricetag-outline" size={18} color={colors.muted} />
            <TextInput
              style={styles.input}
              placeholder="مثلاً کارت به کارت بانک ملی"
              value={name}
              onChangeText={setName}
            />
          </View>

          <Text style={styles.label}>نوع روش پرداخت</Text>
          <View style={styles.typeGrid}>
            {PAYMENT_TYPES.map((key) => {
              const meta = PAYMENT_TYPE_META[key];
              const active = type === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setType(key)}
                  style={[styles.typeOption, active && styles.typeOptionActive]}
                >
                  <Ionicons
                    name={meta.icon}
                    size={15}
                    color={active ? colors.success : colors.muted}
                  />
                  <Text
                    style={[styles.typeOptionText, active && { color: colors.success }]}
                  >
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.twoColumns}>
            <View style={styles.column}>
              <Text style={styles.label}>نام بانک</Text>
              <TextInput
                style={styles.numericInput}
                placeholder="مثلاً ملی"
                value={bankName}
                onChangeText={setBankName}
              />
            </View>
            <View style={styles.column}>
              <Text style={styles.label}>صاحب حساب</Text>
              <TextInput
                style={styles.numericInput}
                placeholder="نام صاحب حساب"
                value={accountHolder}
                onChangeText={setAccountHolder}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="keypad-outline" size={16} color={colors.secondary} />
            <Text style={styles.sectionTitle}>اطلاعات واریز</Text>
          </View>

          <Text style={styles.label}>شماره کارت</Text>
          <TextInput
            style={styles.numericInput}
            placeholder="۶۰۳۷۹۹۱۲۳۴۵۶۷۸۹۰"
            value={cardNumber}
            onChangeText={(text) => setCardNumber(digitsOnly(text).slice(0, 16))}
            keyboardType="numeric"
          />
          {cardNumber ? (
            <Text style={styles.hint}>
              {groupDigits(cardNumber)} · {toFaDigits(cardNumber.length)} از{" "}
              {toFaDigits(16)} رقم
            </Text>
          ) : null}

          <Text style={styles.label}>شماره شبا</Text>
          <TextInput
            style={styles.numericInput}
            placeholder="IR123456789012345678901234"
            value={sheba}
            onChangeText={(text) =>
              setSheba(
                text
                  .toUpperCase()
                  .replace(/\s/g, "")
                  .replace(/[^IR0-9]/g, "")
                  .slice(0, 26),
              )
            }
            autoCapitalize="characters"
          />
          {sheba ? (
            <Text style={styles.hint}>
              {toFaDigits(sheba.replace(/^IR/, "").length)} رقم بعد از IR
            </Text>
          ) : null}

          <Text style={styles.label}>آدرس کیف پول / ارز دیجیتال</Text>
          <TextInput
            style={styles.addressInput}
            placeholder="مثلاً آدرس USDT TRC20"
            value={cryptoAddress}
            onChangeText={setCryptoAddress}
            autoCapitalize="none"
          />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="options-outline" size={16} color={colors.violet} />
            <Text style={styles.sectionTitle}>نمایش و وضعیت</Text>
          </View>

          <Text style={styles.label}>ترتیب نمایش</Text>
          <TextInput
            style={styles.numericInput}
            placeholder="0"
            value={sortOrder}
            onChangeText={(text) => setSortOrder(digitsOnly(text).slice(0, 4))}
            keyboardType="numeric"
          />
          <Text style={styles.hint}>عدد کمتر، بالاتر نمایش داده می‌شود.</Text>

          <View style={styles.switchRow}>
            <View style={styles.switchTextBlock}>
              <Text style={styles.switchTitle}>این روش فعال باشد</Text>
              <Text style={styles.switchHint}>
                روش‌های غیرفعال در چک‌اوت به مشتری نشان داده نمی‌شوند.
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
          <PrimaryButton label={isEdit ? "ذخیره تغییرات" : "ساخت روش پرداخت"} onPress={save} loading={saving} disabled={saving} icon="checkmark" style={{ flex: 2 }} />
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
    addressInput: {
      minHeight: 46,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      paddingHorizontal: 12,
      color: colors.fg,
      fontFamily: "Vazirmatn_400Regular",
      fontSize: 12,
      textAlign: "right",
    },
    hint: {
      color: colors.mutedSoft,
      fontSize: 10.5,
      lineHeight: 16,
      marginTop: 5,
      textAlign: "right",
    },

    typeGrid: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 6 },
    typeOption: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
    },
    typeOptionActive: {
      backgroundColor: colors.successBg,
      borderColor: colors.success,
    },
    typeOptionText: { color: colors.muted, fontSize: 11, fontWeight: "700" },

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
