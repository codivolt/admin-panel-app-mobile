import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { bulkUpdatePrices, getCategories, getProducts } from "../api/client";
import type { Category } from "../api/types";
import { BottomSheetModal } from "../components/BottomSheetModal";
import { Input } from "../components/Input";
import { PrimaryButton } from "../components/PrimaryButton";
import { Text } from "../components/Typography";
import { notifyError, toast } from "../components/Toast";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { toFaDigits } from "../utils/format";

interface BulkPriceModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function BulkPriceModal({ visible, onClose, onSuccess }: BulkPriceModalProps) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [categoryId, setCategoryId] = useState<string>("");
  const [percentage, setPercentage] = useState("");
  const [productsCount, setProductsCount] = useState(0);
  const [loadingCount, setLoadingCount] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setCategoryId("");
    setPercentage("");
    setProductsCount(0);
    (async () => {
      setLoadingCategories(true);
      try {
        const res: any = await getCategories(1, 100);
        const cats = res?.data ?? res ?? [];
        setCategories(Array.isArray(cats) ? cats : []);
      } catch {
        setCategories([]);
      } finally {
        setLoadingCategories(false);
      }
    })();
  }, [visible]);

  useEffect(() => {
    if (!categoryId) {
      setProductsCount(0);
      return;
    }
    loadCount();
  }, [categoryId]);

  const loadCount = async () => {
    setLoadingCount(true);
    try {
      const res: any = await getProducts(1, 1, { categoryId });
      setProductsCount(res.total ?? 0);
    } catch {
      setProductsCount(0);
    } finally {
      setLoadingCount(false);
    }
  };

  const handleSubmit = async () => {
    if (!categoryId || !percentage) {
      notifyError("لطفاً دسته‌بندی و درصد را وارد کنید");
      return;
    }
    if (productsCount === 0) {
      notifyError("این دسته‌بندی محصولی ندارد");
      return;
    }

    setSubmitting(true);
    try {
      const res = await bulkUpdatePrices(categoryId, parseFloat(percentage));
      toast.success(`قیمت ${toFaDigits(res.affected)} محصول بروزرسانی شد`);
      onSuccess();
      onClose();
    } catch {
      notifyError("خطا در بروزرسانی قیمت‌ها");
    } finally {
      setSubmitting(false);
    }
  };

  const percentageNum = parseFloat(percentage) || 0;
  const actionLabel = percentageNum > 0 ? "افزایش" : percentageNum < 0 ? "کاهش" : "تغییر";

  const footer = (
    <View style={styles.footer}>
      <PrimaryButton
        label="اعمال تغییرات"
        onPress={handleSubmit}
        loading={submitting}
        disabled={!categoryId || !percentage || productsCount === 0 || loadingCount}
        icon="checkmark-circle"
      />
    </View>
  );

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="تغییر دسته‌جمعی قیمت"
      subtitle="قیمت محصولات یک دسته‌بندی را تغییر دهید"
      icon="pricetag"
      footer={footer}
    >
      <View style={styles.content}>
        <Text style={styles.label}>دسته‌بندی را انتخاب کنید</Text>
        {loadingCategories ? (
          <View style={styles.loadingBox}>
            <Text style={styles.loadingText}>در حال بارگذاری...</Text>
          </View>
        ) : categories.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="folder-open-outline" size={24} color={colors.muted} />
            <Text style={styles.emptyText}>هیچ دسته‌بندی یافت نشد</Text>
          </View>
        ) : (
          <ScrollView
            style={styles.categoryList}
            contentContainerStyle={styles.categoryListContent}
            nestedScrollEnabled
          >
            {categories.map((cat) => {
              const active = categoryId === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setCategoryId(cat.id)}
                  style={[styles.categoryItem, active && styles.categoryItemActive]}
                >
                  <View style={styles.categoryLeft}>
                    <Ionicons
                      name={active ? "radio-button-on" : "radio-button-off"}
                      size={20}
                      color={active ? colors.primary : colors.muted}
                    />
                    <Ionicons
                      name="folder-outline"
                      size={18}
                      color={active ? colors.primary : colors.muted}
                    />
                    <Text style={[styles.categoryName, active && styles.categoryNameActive]}>
                      {cat.name}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {categoryId && (
          <View style={styles.countBox}>
            <Ionicons name="cube-outline" size={16} color={colors.primary} />
            <Text style={styles.countText}>
              {loadingCount
                ? "در حال محاسبه تعداد محصولات..."
                : `تعداد محصولات: ${toFaDigits(productsCount)}`}
            </Text>
          </View>
        )}

        <Input
          label="درصد تغییر"
          value={percentage}
          onChangeText={setPercentage}
          placeholder="مثلاً 10 یا -5"
          keyboardType="numeric"
          icon="trending-up"
          hint="عدد مثبت برای افزایش، عدد منفی برای کاهش"
        />

        {categoryId && percentage && productsCount > 0 && (
          <View style={styles.previewBox}>
            <Ionicons name="information-circle" size={18} color={colors.primary} />
            <Text style={styles.previewText}>
              {actionLabel} {toFaDigits(Math.abs(percentageNum))}٪ در قیمت{" "}
              {toFaDigits(productsCount)} محصول
            </Text>
          </View>
        )}
      </View>
    </BottomSheetModal>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    content: {
      gap: spacing.md,
    },
    label: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.muted,
    },
    loadingBox: {
      paddingVertical: spacing.md,
      alignItems: "center",
    },
    loadingText: {
      fontSize: 12,
      color: colors.muted,
    },
    emptyBox: {
      paddingVertical: spacing.xl,
      alignItems: "center",
      gap: 8,
    },
    emptyText: {
      fontSize: 12,
      color: colors.muted,
    },
    categoryList: {
      maxHeight: 200,
    },
    categoryListContent: {
      gap: 8,
    },
    categoryItem: {
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
    },
    categoryItemActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    categoryLeft: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 10,
    },
    categoryName: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.fg,
      flex: 1,
    },
    categoryNameActive: {
      color: colors.primary,
      fontWeight: "700",
    },
    countBox: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 8,
      padding: spacing.md,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    countText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.fg,
    },
    previewBox: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 8,
      padding: spacing.md,
      borderRadius: radius.lg,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    previewText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.fg,
      flex: 1,
    },
    footer: {
      paddingBottom: spacing.sm,
    },
  });
