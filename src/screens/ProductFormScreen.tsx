import { useNavigation, usePreventRemove, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as ImagePicker from "expo-image-picker";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import {
  createProduct,
  createProductAttributeValue,
  deleteProductAttributeValue,
  getBrands,
  getCategories,
  getCategoryAttributes,
  getProduct,
  getProductAttributeValues,
  getWarehouses,
  imageFormData,
  resolveImage,
  updateProduct,
  updateProductAttributeValue,
  uploadProductImage,
} from "../api/client";
import type { Brand, Category, CategoryAttribute, Product } from "../api/types";
import type { Warehouse } from "../api/client";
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

export function ProductFormScreen() {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const params = useRoute().params as { id?: string } | undefined;
  const id = params?.id;
  const isEdit = !!id;

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [sku, setSku] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [brandId, setBrandId] = useState<string | null>(null);
  const [warehouseId, setWarehouseId] = useState<string | null>(null);

  const [attributes, setAttributes] = useState<CategoryAttribute[]>([]);
  const [attrValues, setAttrValues] = useState<Record<string, string>>({});
  const [attrValueIds, setAttrValueIds] = useState<Record<string, string>>({});
  const [loadingAttrs, setLoadingAttrs] = useState(false);

  const initialRef = useRef({
    name: "",
    slug: "",
    description: "",
    price: "",
    stock: "",
    sku: "",
    isActive: true,
    categoryId: null as string | null,
    brandId: null as string | null,
    warehouseId: null as string | null,
    imageUrl: null as string | null,
  });
  const [leaving, setLeaving] = useState(false);

  const dirty =
    name !== initialRef.current.name ||
    slug !== initialRef.current.slug ||
    description !== initialRef.current.description ||
    price !== initialRef.current.price ||
    stock !== initialRef.current.stock ||
    sku !== initialRef.current.sku ||
    isActive !== initialRef.current.isActive ||
    categoryId !== initialRef.current.categoryId ||
    brandId !== initialRef.current.brandId ||
    warehouseId !== initialRef.current.warehouseId ||
    imageUrl !== initialRef.current.imageUrl;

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
    (async () => {
      try {
        const [catRes, brandRes, warehouseRes] = await Promise.all([
          getCategories(1, 100),
          getBrands(1, 100),
          getWarehouses(1, 100),
        ]);
        setCategories(catRes?.data ?? []);
        setBrands(brandRes?.data ?? []);
        setWarehouses(warehouseRes?.data ?? []);
      } catch (e) {
        notifyError(e);
      }
    })();
  }, []);

  const loadAttributes = async (catId: string | null) => {
    if (!catId) {
      setAttributes([]);
      return;
    }
    setLoadingAttrs(true);
    try {
      const res: any = await getCategoryAttributes(catId);
      const list: CategoryAttribute[] = Array.isArray(res) ? res : res?.data ?? [];
      setAttributes(list);
    } catch (e) {
      notifyError(e);
      setAttributes([]);
    } finally {
      setLoadingAttrs(false);
    }
  };

  useEffect(() => {
    if (!isEdit || !id) return;
    (async () => {
      try {
        const product: any = await getProduct(id);
        setName(product?.name ?? "");
        setSlug(product?.slug ?? "");
        setDescription(product?.description ?? "");
        setPrice(product?.price != null ? String(product.price) : "");
        setStock(product?.stock != null ? String(product.stock) : "");
        setSku(product?.sku ?? "");
        setIsActive(product?.isActive ?? true);
        const cid = product?.categoryId ?? product?.category?.id ?? null;
        const bid = product?.brandId ?? product?.brand?.id ?? null;
        setCategoryId(cid);
        setBrandId(bid);
        if (product?.imageUrl) setImageUrl(product.imageUrl);

        if (cid) await loadAttributes(cid);

        try {
          const vals: any = await getProductAttributeValues(id);
          const list = Array.isArray(vals) ? vals : vals?.data ?? [];
          const vmap: Record<string, string> = {};
          const imap: Record<string, string> = {};
          list.forEach((v: any) => {
            vmap[v.attributeId] = v.value;
            imap[v.attributeId] = v.id;
          });
          setAttrValues(vmap);
          setAttrValueIds(imap);
        } catch {
          // ignore
        }

        initialRef.current = {
          name: product?.name ?? "",
          slug: product?.slug ?? "",
          description: product?.description ?? "",
          price: product?.price != null ? String(product.price) : "",
          stock: product?.stock != null ? String(product.stock) : "",
          sku: product?.sku ?? "",
          isActive: product?.isActive ?? true,
          categoryId: cid,
          brandId: bid,
          warehouseId: null,
          imageUrl: product?.imageUrl ?? null,
        };
      } catch (e) {
        notifyError(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  useEffect(() => {
    // load attributes when category changes during create/edit (but edit initial handled above)
    if (!categoryId) return;
    // avoid reloading if attributes already loaded for this category
    if (attributes.length && attributes[0]?.categoryId === categoryId) return;
    loadAttributes(categoryId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId]);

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
      try {
        const res: any = await uploadProductImage(imageFormData(asset));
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
    } catch (e) {
      setImagePreview(null);
      notifyError(e);
    }
  };

  const save = async () => {
    if (!name.trim()) {
      toast.error("نام محصول را وارد کنید");
      return;
    }
    if (!categoryId) {
      toast.error("دسته‌بندی را انتخاب کنید");
      return;
    }
    setSaving(true);
    try {
      const payload: any = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        description: description.trim() || undefined,
        price: price ? Number(price) : 0,
        stock: stock ? Number(stock) : 0,
        sku: sku.trim() || undefined,
        categoryId,
        brandId: brandId || undefined,
        isActive,
        ...(!isEdit && warehouseId ? { warehouseId } : {}),
        ...(imageUrl ? { imageUrl } : {}),
      };

      let pid = id;
      if (isEdit && id) {
        await updateProduct(id, payload);
      } else {
        const res: any = await createProduct(payload);
        pid = res?.data?.id ?? res?.id;
        if (!pid) throw new Error("ساخت محصول ناموفق بود");
      }

      // save attribute values
      if (pid) {
        await Promise.all(
          attributes.map(async (attr) => {
            const value = (attrValues[attr.id] ?? "").trim();
            const existingId = attrValueIds[attr.id];
            if (value) {
              if (existingId) {
                await updateProductAttributeValue(pid!, existingId, { value });
              } else {
                const created: any = await createProductAttributeValue(pid!, {
                  attributeId: attr.id,
                  value,
                });
                const newId = created?.data?.id ?? created?.id;
                if (newId) {
                  setAttrValueIds((prev) => ({ ...prev, [attr.id]: newId }));
                }
              }
            } else if (existingId) {
              await deleteProductAttributeValue(pid!, existingId);
              setAttrValueIds((prev) => {
                const next = { ...prev };
                delete next[attr.id];
                return next;
              });
            }
          }),
        );
      }

      toast.success(isEdit ? "محصول به‌روزرسانی شد" : "محصول ساخته شد");
      setLeaving(true);
    } catch (e) {
      notifyError(e);
    } finally {
      setSaving(false);
    }
  };

  const preview = imagePreview ?? resolveImage(imageUrl);

  if (loading) {
    return (
      <View style={styles.screen}>
        <AdminHeader title={isEdit ? "ویرایش محصول" : "محصول جدید"} subtitle="در حال بارگذاری" icon="cube" showBack />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AdminHeader title={isEdit ? "ویرایش محصول" : "محصول جدید"} subtitle="اطلاعات و ویژگی‌ها" icon="cube" showBack />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} pointerEvents={saving ? "none" : "auto"}>
          <ImagePickerField imageUri={preview} onPress={pickImage} loading={uploading} label="افزودن تصویر محصول" hint="JPG یا PNG – اختیاری" style={styles.imagePicker} />

          <View style={styles.field}>
            <Text style={styles.label}>نام محصول *</Text>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="مثلاً گوشی هوشمند" value={name} onChangeText={setName} />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>اسلاگ (اختیاری)</Text>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="smartphone" value={slug} onChangeText={setSlug} />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>توضیحات (اختیاری)</Text>
            <View style={[styles.inputWrap, styles.multilineWrap]}>
              <TextInput style={[styles.input, styles.multiline]} placeholder="توضیح کوتاه" value={description} onChangeText={setDescription} multiline />
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.label}>قیمت</Text>
              <View style={styles.inputWrap}>
                <TextInput style={styles.input} placeholder="0" value={price} onChangeText={(t) => setPrice(t.replace(/[^\d]/g, ""))} keyboardType="numeric" />
              </View>
            </View>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.label}>موجودی</Text>
              <View style={styles.inputWrap}>
                <TextInput style={styles.input} placeholder="0" value={stock} onChangeText={(t) => setStock(t.replace(/[^\d]/g, ""))} keyboardType="numeric" />
              </View>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>کد محصول (SKU) اختیاری</Text>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="SKU-123" value={sku} onChangeText={setSku} />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>دسته‌بندی *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {categories.map((c) => {
                const active = categoryId === c.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => {
                      setCategoryId(c.id);
                      setAttrValues({});
                      setAttrValueIds({});
                    }}
                    style={[styles.catChip, active && styles.catChipActive]}
                  >
                    <Text style={[styles.catChipText, active && styles.catChipTextActive]}>{c.name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>برند (اختیاری)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              <Pressable
                onPress={() => setBrandId(null)}
                style={[styles.catChip, brandId === null && styles.catChipActive]}
              >
                <Text style={[styles.catChipText, brandId === null && styles.catChipTextActive]}>بدون برند</Text>
              </Pressable>
              {brands.map((b) => {
                const active = brandId === b.id;
                return (
                  <Pressable
                    key={b.id}
                    onPress={() => setBrandId(b.id)}
                    style={[styles.catChip, active && styles.catChipActive]}
                  >
                    <Text style={[styles.catChipText, active && styles.catChipTextActive]}>{b.name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {!isEdit && (
            <View style={styles.field}>
              <Text style={styles.label}>انبار (اختیاری)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                <Pressable
                  onPress={() => setWarehouseId(null)}
                  style={[styles.catChip, warehouseId === null && styles.catChipActive]}
                >
                  <Text style={[styles.catChipText, warehouseId === null && styles.catChipTextActive]}>بدون انبار</Text>
                </Pressable>
                {warehouses.map((warehouse) => {
                  const active = warehouseId === warehouse.id;
                  return (
                    <Pressable
                      key={warehouse.id}
                      onPress={() => setWarehouseId(warehouse.id)}
                      style={[styles.catChip, active && styles.catChipActive]}
                    >
                      <Text style={[styles.catChipText, active && styles.catChipTextActive]}>{warehouse.name}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <Text style={styles.hintText}>
                {warehouses.length === 0
                  ? "هنوز انباری ساخته نشده است."
                  : "محصول با موجودی فعلی به انبار انتخاب‌شده اضافه می‌شود."}
              </Text>
            </View>
          )}

          <ToggleRow
            label="نمایش در فروشگاه"
            hint={isActive ? "این محصول فعال است" : "این محصول غیرفعال است"}
            value={isActive}
            onChange={setIsActive}
          />

          {categoryId ? (
            <View style={styles.attrsSection}>
              <Text style={styles.sectionTitle}>ویژگی‌های دسته‌بندی</Text>
              {loadingAttrs ? (
                <ActivityIndicator color={colors.primary} />
              ) : attributes.length === 0 ? (
                <Text style={styles.emptyAttrs}>ویژگی‌ای برای این دسته تعریف نشده است.</Text>
              ) : (
                attributes.map((attr) => {
                  const isSelect = attr.type === "select";
                  const options = attr.options ? (typeof attr.options === "string" ? JSON.parse(attr.options) : attr.options) : [];
                  const value = attrValues[attr.id] ?? "";
                  return (
                    <View key={attr.id} style={styles.attrCard}>
                      <Text style={styles.attrLabel}>
                        {attr.name} {attr.isRequired ? "*" : ""}
                      </Text>
                      {isSelect ? (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                          {(options as string[]).map((opt) => {
                            const active = value === opt;
                            return (
                              <Pressable
                                key={opt}
                                onPress={() => setAttrValues((prev) => ({ ...prev, [attr.id]: opt }))}
                                style={[styles.catChip, active && styles.catChipActive]}
                              >
                                <Text style={[styles.catChipText, active && styles.catChipTextActive]}>{opt}</Text>
                              </Pressable>
                            );
                          })}
                        </ScrollView>
                      ) : attr.type === "boolean" ? (
                        <Pressable
                          style={styles.toggleRow}
                          onPress={() =>
                            setAttrValues((prev) => ({
                              ...prev,
                              [attr.id]: prev[attr.id] === "true" ? "false" : "true",
                            }))
                          }
                        >
                          <Text style={styles.toggleSub}>
                            {value === "true" ? "بله" : "خیر"}
                          </Text>
                          <View style={[styles.switch, value === "true" && styles.switchOn]}>
                            <View style={[styles.switchKnob, value === "true" && { transform: [{ translateX: 20 }] }]} />
                          </View>
                        </Pressable>
                      ) : (
                        <View style={styles.inputWrap}>
                          <TextInput
                            style={styles.input}
                            placeholder={attr.type === "number" ? "عدد" : "مقدار"}
                            value={value}
                            onChangeText={(v) => setAttrValues((prev) => ({ ...prev, [attr.id]: v }))}
                            keyboardType={attr.type === "number" ? "numeric" : "default"}
                          />
                        </View>
                      )}
                    </View>
                  );
                })
              )}
            </View>
          ) : null}

          <PrimaryButton label={isEdit ? "ذخیره تغییرات" : "ایجاد محصول"} onPress={save} loading={saving} disabled={saving || uploading} style={{ marginTop: spacing.md }} />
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
    row: { flexDirection: "row-reverse", gap: spacing.md },

    toggleRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.md },
    toggleSub: { color: colors.muted, fontSize: 11.5, marginTop: 2 },
    switch: { width: 44, height: 26, borderRadius: 13, backgroundColor: colors.surface2, justifyContent: "center", paddingHorizontal: 3 },
    switchOn: { backgroundColor: colors.primary },
    switchKnob: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff" },

    chipsRow: { gap: spacing.sm, paddingVertical: 4 },
    catChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
    catChipActive: { backgroundColor: colors.primarySoft, borderColor: "rgba(255,45,111,0.4)" },
    catChipText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
    catChipTextActive: { color: colors.primary },

    attrsSection: { marginTop: spacing.md, marginBottom: spacing.md },
    sectionTitle: { color: colors.fg, fontSize: 14, fontWeight: "800", marginBottom: spacing.sm },
    attrCard: { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.sm },
    attrLabel: { color: colors.fgSoft, fontSize: 12, fontWeight: "700", marginBottom: 6 },
    emptyAttrs: { color: colors.muted, fontSize: 12, textAlign: "center", paddingVertical: spacing.md },
    hintText: { color: colors.mutedSoft, fontSize: 10.5, lineHeight: 16, marginTop: 4 },
  });
