import { Ionicons } from "@expo/vector-icons";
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

import {
  createWarehouse,
  getWarehouse,
  updateWarehouse,
} from "../api/client";
import { AdminHeader } from "../components/AdminHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { ToggleRow } from "../components/ToggleRow";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function WarehouseFormScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  const params = (route.params ?? {}) as { id?: string };
  const isEdit = !!params.id;
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  const initialRef = useRef({
    name: "",
    address: "",
    description: "",
    isActive: true,
  });
  const [leaving, setLeaving] = useState(false);

  const dirty =
    name !== initialRef.current.name ||
    address !== initialRef.current.address ||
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
    if (!isEdit || !params.id) return;
    void (async () => {
      setLoading(true);
      try {
        const warehouse = await getWarehouse(params.id!);
        setName(warehouse.name ?? "");
        setAddress(warehouse.address ?? "");
        setDescription(warehouse.description ?? "");
        setIsActive(warehouse.isActive ?? true);
        initialRef.current = {
          name: warehouse.name ?? "",
          address: warehouse.address ?? "",
          description: warehouse.description ?? "",
          isActive: warehouse.isActive ?? true,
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
      toast.error("نام انبار را وارد کنید");
      return;
    }
    if (trimmedName.length > 150) {
      toast.error("نام انبار حداکثر ۱۵۰ کاراکتر است");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        address: address.trim() || null,
        description: description.trim() || null,
        isActive,
      };
      if (isEdit && params.id) {
        await updateWarehouse(params.id, payload);
        toast.success("انبار به‌روزرسانی شد");
      } else {
        await createWarehouse(payload);
        toast.success("انبار ساخته شد");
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
      title={isEdit ? "ویرایش انبار" : "انبار جدید"}
      subtitle={isEdit ? "نام، آدرس و وضعیت انبار" : "افزودن انبار به فروشگاه"}
      icon="archive"
      showBack
    />
  );

  if (loading) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.loadingText}>در حال دریافت انبار…</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {header}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          pointerEvents={saving ? "none" : "auto"}
        >
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Ionicons name="home-outline" size={16} color={colors.primary} />
              <Text style={styles.sectionTitle}>اطلاعات انبار</Text>
            </View>

            <Text style={styles.label}>نام انبار</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="pricetag-outline" size={17} color={colors.muted} />
              <TextInput
                style={styles.input}
                placeholder="مثلاً انبار مرکزی"
                value={name}
                onChangeText={setName}
                maxLength={150}
              />
            </View>

            <Text style={styles.label}>آدرس</Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="location-outline"
                size={17}
                color={colors.muted}
              />
              <TextInput
                style={styles.input}
                placeholder="آدرس انبار"
                value={address}
                onChangeText={setAddress}
                maxLength={300}
              />
            </View>

            <Text style={styles.label}>توضیحات</Text>
            <TextInput
              style={styles.textArea}
              placeholder="توضیحات اختیاری…"
              value={description}
              onChangeText={setDescription}
              multiline
              maxLength={1000}
            />
          </View>

          <View style={styles.section}>
            <ToggleRow
              label="این انبار فعال باشد"
              hint={
                isActive
                  ? "انبار فعال در انتخاب‌ها نمایش داده می‌شود"
                  : "این انبار غیرفعال است"
              }
              value={isActive}
              onChange={setIsActive}
            />
          </View>

          <PrimaryButton
            label={isEdit ? "ذخیره تغییرات" : "ساخت انبار"}
            onPress={save}
            loading={saving}
            disabled={saving}
            icon="checkmark"
            style={{ marginTop: spacing.md }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.sm,
    },
    loadingText: { color: colors.muted, fontSize: 12.5, fontWeight: "600" },
    content: { padding: spacing.lg, paddingBottom: 120, gap: spacing.md },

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
  });
