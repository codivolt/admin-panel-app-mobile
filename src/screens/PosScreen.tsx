import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  createPosCustomer,
  createPosSale,
  getProducts,
  searchPosCustomers,
  type PosCustomer,
} from "../api/client";
import type { Product } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { Badge } from "../components/Badge";
import { PrimaryButton } from "../components/PrimaryButton";
import { SearchField } from "../components/SearchField";
import { notifyError, toast } from "../components/Toast";
import { Text } from "../components/Typography";
import { Input } from "../components/Input";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { formatPrice, toFaDigits } from "../utils/format";

type PaymentMethod = "cash" | "card";
type DiscountMode = "amount" | "percent";

interface CartLine {
  product: Product;
  quantity: number;
}

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: "cash", label: "نقدی", icon: "cash-outline" },
  { value: "card", label: "کارتخوان", icon: "card-outline" },
];

const DISCOUNT_OPTIONS: { value: DiscountMode; label: string }[] = [
  { value: "amount", label: "مبلغی (تومان)" },
  { value: "percent", label: "درصدی (٪)" },
];

function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function customerName(customer: PosCustomer): string {
  return (
    [customer.firstName, customer.lastName].filter(Boolean).join(" ") ||
    customer.phone ||
    customer.email ||
    "مشتری"
  );
}

export function PosScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();

  const [productSearch, setProductSearch] = useState("");
  const [debouncedProductSearch, setDebouncedProductSearch] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [cart, setCart] = useState<CartLine[]>([]);

  const [customerSearch, setCustomerSearch] = useState("");
  const [customers, setCustomers] = useState<PosCustomer[]>([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<PosCustomer | null>(null);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newFirstName, setNewFirstName] = useState("");
  const [newLastName, setNewLastName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [creatingCustomer, setCreatingCustomer] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [discountMode, setDiscountMode] = useState<DiscountMode>("amount");
  const [discountInput, setDiscountInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const refreshProducts = async (search = debouncedProductSearch) => {
    try {
      const result = await getProducts(1, 50, {
        search,
        isActive: true,
      });
      setProducts(result.data.filter((product) => product.isActive !== false));
    } catch (error) {
      notifyError(error);
    }
  };

  useEffect(() => {
    const timer = setTimeout(
      () => setDebouncedProductSearch(productSearch.trim()),
      350,
    );
    return () => clearTimeout(timer);
  }, [productSearch]);

  useEffect(() => {
    let active = true;
    setProductsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const result = await getProducts(1, 50, {
          search: debouncedProductSearch,
          isActive: true,
        });
        if (active) {
          setProducts(result.data.filter((product) => product.isActive !== false));
        }
      } catch (error) {
        if (active) setProducts([]);
        notifyError(error);
      } finally {
        if (active) setProductsLoading(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [debouncedProductSearch]);

  useEffect(() => {
    const term = customerSearch.trim();
    if (selectedCustomer || term.length < 2) {
      setCustomers([]);
      setCustomersLoading(false);
      return;
    }

    let active = true;
    setCustomersLoading(true);
    const timer = setTimeout(async () => {
      try {
        const result = await searchPosCustomers(term);
        if (active) setCustomers(result);
      } catch (error) {
        notifyError(error);
      } finally {
        if (active) setCustomersLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customerSearch, selectedCustomer]);

  const subtotal = cart.reduce(
    (sum, line) => sum + Number(line.product.price) * line.quantity,
    0,
  );
  const rawDiscount = Math.max(0, Number(toLatinDigits(discountInput)) || 0);
  const discountValue =
    discountMode === "percent"
      ? Math.round((subtotal * Math.min(rawDiscount, 100)) / 100)
      : Math.min(Math.round(rawDiscount), subtotal);
  const total = Math.max(0, subtotal - discountValue);
  const itemCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const discountCapped =
    (discountMode === "percent" && rawDiscount > 100) ||
    (discountMode === "amount" && rawDiscount > subtotal && subtotal > 0);

  const addProduct = (product: Product) => {
    if (product.stock <= 0) return;
    setCart((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (!existing) return [...current, { product, quantity: 1 }];
      if (existing.quantity >= product.stock) return current;
      return current.map((line) =>
        line.product.id === product.id
          ? { ...line, quantity: line.quantity + 1 }
          : line,
      );
    });
  };

  const changeQuantity = (productId: string, delta: number) => {
    setCart((current) =>
      current
        .map((line) => {
          if (line.product.id !== productId) return line;
          const next = Math.min(line.quantity + delta, line.product.stock);
          return { ...line, quantity: Math.max(1, next) };
        })
        .filter((line) => line.quantity > 0),
    );
  };

  const removeLine = (productId: string) => {
    setCart((current) => current.filter((line) => line.product.id !== productId));
  };

  const handleClearCart = () => {
    Alert.alert("پاک کردن سبد", "همه کالاها از سبد حذف شوند؟", [
      { text: "انصراف", style: "cancel" },
      {
        text: "پاک کردن",
        style: "destructive",
        onPress: () => setCart([]),
      },
    ]);
  };

  const changeDiscountMode = (mode: DiscountMode) => {
    if (mode === discountMode) return;
    if (subtotal > 0) {
      if (mode === "percent") {
        const amount = Math.min(rawDiscount, subtotal);
        setDiscountInput(String(Math.round((amount / subtotal) * 100)));
      } else {
        const percent = Math.min(rawDiscount, 100);
        setDiscountInput(String(Math.round((percent / 100) * subtotal)));
      }
    } else {
      setDiscountInput("");
    }
    setDiscountMode(mode);
  };

  const resetCustomerForm = () => {
    setShowNewCustomer(false);
    setNewFirstName("");
    setNewLastName("");
    setNewPhone("");
  };

  const selectCustomer = (customer: PosCustomer) => {
    setSelectedCustomer(customer);
    setCustomerSearch("");
    setCustomers([]);
    resetCustomerForm();
  };

  const handleCreateCustomer = async () => {
    const phone = toLatinDigits(newPhone.trim());
    if (!newFirstName.trim()) {
      toast.error("نام مشتری را وارد کنید");
      return;
    }
    if (!phone) {
      toast.error("شماره موبایل مشتری را وارد کنید");
      return;
    }
    if (!/^[0-9+\-\s]{7,}$/.test(phone)) {
      toast.error("شماره موبایل معتبر نیست");
      return;
    }

    setCreatingCustomer(true);
    try {
      const customer = await createPosCustomer({
        firstName: newFirstName.trim(),
        ...(newLastName.trim() ? { lastName: newLastName.trim() } : {}),
        phone,
      });
      selectCustomer(customer);
      toast.success("مشتری ثبت شد");
    } catch (error) {
      notifyError(error);
    } finally {
      setCreatingCustomer(false);
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (cart.length === 0) {
      toast.error("سبد فروش خالی است");
      return;
    }

    setSubmitting(true);
    try {
      const order = await createPosSale({
        items: cart.map((line) => ({
          productId: line.product.id,
          quantity: line.quantity,
        })),
        ...(selectedCustomer ? { customerId: selectedCustomer.id } : {}),
        paymentMethod,
        ...(discountValue > 0 ? { discountAmount: discountValue } : {}),
      });
      toast.success(
        `فروش حضوری ثبت شد${order.orderCode ? ` · ${order.orderCode}` : ""}`,
      );
      setCart([]);
      setSelectedCustomer(null);
      setCustomerSearch("");
      setCustomers([]);
      resetCustomerForm();
      setDiscountInput("");
      setPaymentMethod("cash");
      await refreshProducts();
    } catch (error) {
      notifyError(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AdminHeader
        title="فروش حضوری"
        subtitle="ثبت فروش در فروشگاه و کسر خودکار موجودی"
        icon="cart"
      />

      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <View style={styles.sectionIcon}>
              <Ionicons name="cube-outline" size={16} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>محصولات</Text>
            <Text style={styles.sectionHint}>{toFaDigits(products.length)} مورد</Text>
          </View>

          <SearchField
            value={productSearch}
            onChangeText={setProductSearch}
            placeholder="جستجوی نام محصول…"
            style={styles.searchField}
          />

          {productsLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.loadingText}>در حال بارگذاری محصولات…</Text>
            </View>
          ) : products.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={22} color={colors.muted} />
              <Text style={styles.emptyTitle}>محصولی پیدا نشد</Text>
              <Text style={styles.emptyText}>عبارت جستجو را تغییر دهید.</Text>
            </View>
          ) : (
            products.map((product) => {
              const inCart =
                cart.find((line) => line.product.id === product.id)?.quantity ?? 0;
              const outOfStock = product.stock <= 0;
              const reachedLimit = inCart >= product.stock;
              return (
                <View key={product.id} style={styles.productRow}>
                  <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={1}>
                      {product.name}
                    </Text>
                    <Text style={styles.productMeta} numberOfLines={1}>
                      {product.category?.name ?? product.sku ?? "بدون دسته‌بندی"}
                    </Text>
                    <Text style={styles.productPrice}>
                      {formatPrice(product.price)} تومان
                    </Text>
                  </View>
                  <View style={styles.productSide}>
                    <Text
                      style={[
                        styles.stockText,
                        { color: outOfStock ? colors.danger : colors.success },
                      ]}
                    >
                      {outOfStock ? "ناموجود" : `${toFaDigits(product.stock)} موجود`}
                    </Text>
                    <Pressable
                      onPress={() => addProduct(product)}
                      disabled={outOfStock || reachedLimit}
                      style={({ pressed }) => [
                        styles.addButton,
                        (outOfStock || reachedLimit) && styles.disabled,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons name="add" size={14} color={colors.primary} />
                      <Text style={styles.addButtonText}>افزودن</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <View style={styles.sectionIcon}>
              <Ionicons name="cart-outline" size={16} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>سبد فروش</Text>
            <Badge label={`${toFaDigits(itemCount)} قلم`} color="primary" />
            {cart.length > 0 ? (
              <Pressable
                onPress={handleClearCart}
                accessibilityRole="button"
                accessibilityLabel="پاک کردن سبد"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={({ pressed }) => [
                  styles.clearCartBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="trash-outline" size={13} color={colors.danger} />
                <Text style={styles.clearCartText}>پاک کردن</Text>
              </Pressable>
            ) : null}
          </View>

          {cart.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="cart-outline" size={22} color={colors.muted} />
              <Text style={styles.emptyTitle}>سبد خالی است</Text>
              <Text style={styles.emptyText}>
                از لیست محصولات، کالا اضافه کنید.
              </Text>
            </View>
          ) : (
            cart.map((line) => (
              <View key={line.product.id} style={styles.cartLine}>
                <View style={styles.cartTop}>
                  <Text style={styles.cartName} numberOfLines={1}>
                    {line.product.name}
                  </Text>
                  <Pressable
                    onPress={() => removeLine(line.product.id)}
                    accessibilityRole="button"
                    accessibilityLabel="حذف کالا از سبد"
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={styles.removeButton}
                  >
                    <Ionicons name="close" size={15} color={colors.muted} />
                  </Pressable>
                </View>
                <View style={styles.cartBottom}>
                  <Text style={styles.cartUnitPrice}>
                    {formatPrice(line.product.price)} × {toFaDigits(line.quantity)}
                  </Text>
                  <View style={styles.qtyBox}>
                    <Pressable
                      onPress={() => changeQuantity(line.product.id, -1)}
                      accessibilityRole="button"
                      accessibilityLabel="کاهش تعداد"
                      hitSlop={{ top: 12, bottom: 12, left: 10, right: 10 }}
                      style={styles.qtyButton}
                    >
                      <Ionicons name="remove" size={14} color={colors.fgSoft} />
                    </Pressable>
                    <Text style={styles.qtyValue}>{toFaDigits(line.quantity)}</Text>
                    <Pressable
                      onPress={() => changeQuantity(line.product.id, 1)}
                      accessibilityRole="button"
                      accessibilityLabel="افزایش تعداد"
                      hitSlop={{ top: 12, bottom: 12, left: 10, right: 10 }}
                      disabled={line.quantity >= line.product.stock}
                      style={[
                        styles.qtyButton,
                        line.quantity >= line.product.stock && styles.disabled,
                      ]}
                    >
                      <Ionicons name="add" size={14} color={colors.fgSoft} />
                    </Pressable>
                  </View>
                  <Text style={styles.lineTotal}>
                    {formatPrice(line.product.price * line.quantity)} تومان
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <View style={styles.sectionIcon}>
              <Ionicons name="person-outline" size={16} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>مشتری</Text>
            {selectedCustomer ? <Badge label="انتخاب شده" color="success" /> : null}
          </View>

          {selectedCustomer ? (
            <View style={styles.selectedCustomer}>
              <View style={styles.customerAvatar}>
                <Ionicons name="person" size={18} color={colors.primary} />
              </View>
              <View style={styles.customerInfo}>
                <Text style={styles.customerName} numberOfLines={1}>
                  {customerName(selectedCustomer)}
                </Text>
                <Text style={styles.customerPhone}>
                  {selectedCustomer.phone
                    ? toFaDigits(selectedCustomer.phone)
                    : selectedCustomer.email ?? "بدون شماره"}
                </Text>
              </View>
              <Pressable
                onPress={() => setSelectedCustomer(null)}
                accessibilityRole="button"
                accessibilityLabel="حذف مشتری انتخاب‌شده"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.removeButton}
              >
                <Ionicons name="close" size={16} color={colors.muted} />
              </Pressable>
            </View>
          ) : (
            <>
              <SearchField
                value={customerSearch}
                onChangeText={setCustomerSearch}
                placeholder="نام یا شماره موبایل مشتری…"
                style={styles.searchField}
              />

              {customersLoading ? (
                <View style={styles.inlineLoading}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={styles.loadingText}>در حال جستجوی مشتری…</Text>
                </View>
              ) : null}

              {!customersLoading && customerSearch.trim().length >= 2 && customers.length === 0 ? (
                <Text style={styles.noCustomerText}>
                  مشتری پیدا نشد؛ می‌توانید مشتری جدید ثبت کنید.
                </Text>
              ) : null}

              {customers.map((customer) => (
                <Pressable
                  key={customer.id}
                  onPress={() => selectCustomer(customer)}
                  style={({ pressed }) => [
                    styles.customerResult,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.customerAvatar}>
                    <Ionicons name="person-outline" size={17} color={colors.secondary} />
                  </View>
                  <View style={styles.customerInfo}>
                    <Text style={styles.customerName} numberOfLines={1}>
                      {customerName(customer)}
                    </Text>
                    <Text style={styles.customerPhone}>
                      {customer.phone ? toFaDigits(customer.phone) : customer.email ?? "—"}
                    </Text>
                  </View>
                  <Text style={styles.selectText}>انتخاب</Text>
                </Pressable>
              ))}

              {!showNewCustomer ? (
                <Pressable
                  onPress={() => setShowNewCustomer(true)}
                  style={({ pressed }) => [
                    styles.newCustomerToggle,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name="person-add-outline" size={16} color={colors.primary} />
                  <Text style={styles.newCustomerToggleText}>ثبت مشتری جدید</Text>
                </Pressable>
              ) : (
                <View style={styles.newCustomerForm}>
                  <Text style={styles.newCustomerTitle}>مشتری جدید</Text>
                  <Input
                    label="نام"
                    placeholder="نام مشتری"
                    value={newFirstName}
                    onChangeText={setNewFirstName}
                  />
                  <Input
                    label="نام خانوادگی"
                    placeholder="نام خانوادگی (اختیاری)"
                    value={newLastName}
                    onChangeText={setNewLastName}
                  />
                  <Input
                    label="شماره موبایل"
                    placeholder="۰۹۱۲…"
                    keyboardType="phone-pad"
                    value={newPhone}
                    onChangeText={setNewPhone}
                  />
                  <View style={styles.formActions}>
                    <Pressable
                      onPress={handleCreateCustomer}
                      disabled={creatingCustomer}
                      style={({ pressed }) => [
                        styles.formPrimary,
                        creatingCustomer && styles.disabled,
                        pressed && styles.pressed,
                      ]}
                    >
                      {creatingCustomer ? (
                        <ActivityIndicator size="small" color="#0b0b12" />
                      ) : (
                        <Text style={styles.formPrimaryText}>ثبت مشتری</Text>
                      )}
                    </Pressable>
                    <Pressable
                      onPress={resetCustomerForm}
                      disabled={creatingCustomer}
                      style={({ pressed }) => [
                        styles.formSecondary,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.formSecondaryText}>انصراف</Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <View style={styles.sectionIcon}>
              <Ionicons name="wallet-outline" size={16} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>پرداخت و تخفیف</Text>
          </View>

          <Text style={styles.fieldLabel}>روش پرداخت</Text>
          <View style={styles.chipRow}>
            {PAYMENT_OPTIONS.map((option) => {
              const active = paymentMethod === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setPaymentMethod(option.value)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Ionicons
                    name={option.icon}
                    size={14}
                    color={active ? colors.primary : colors.muted}
                  />
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>تخفیف</Text>
          <View style={styles.chipRow}>
            {DISCOUNT_OPTIONS.map((option) => {
              const active = discountMode === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => changeDiscountMode(option.value)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Input
            label={discountMode === "percent" ? "درصد تخفیف" : "مبلغ تخفیف (تومان)"}
            placeholder="۰"
            keyboardType="numeric"
            value={discountInput}
            onChangeText={setDiscountInput}
            hint={
              subtotal > 0
                ? `تخفیف اعمال‌شده: ${formatPrice(discountValue)} تومان`
                : undefined
            }
          />
          {discountCapped ? (
            <Text style={styles.discountNote}>
              {discountMode === "percent"
                ? "درصد تخفیف تا ۱۰۰٪ اعمال می‌شود."
                : "تخفیف بیشتر از مبلغ سبد است؛ تا سقف سبد اعمال شد."}
            </Text>
          ) : null}
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>جمع کالاها</Text>
            <Text style={styles.summaryValue}>{formatPrice(subtotal)} تومان</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>تخفیف</Text>
            <Text style={[styles.summaryValue, { color: colors.success }]}>
              {discountValue > 0 ? `− ${formatPrice(discountValue)}` : "۰"} تومان
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.footerTotal}>
          <Text style={styles.footerTotalLabel}>مبلغ قابل دریافت</Text>
          <Text style={styles.footerTotalValue}>{formatPrice(total)} تومان</Text>
        </View>
        <PrimaryButton
          label="ثبت فروش حضوری"
          icon="checkmark-circle"
          onPress={handleSubmit}
          loading={submitting}
          disabled={cart.length === 0}
          style={styles.footerButton}
        />
      </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    scroll: { flex: 1 },
    content: {
      padding: spacing.lg,
      paddingBottom: spacing.lg,
      gap: spacing.md,
    },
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
      gap: spacing.sm,
      marginBottom: spacing.md,
    },
    sectionIcon: {
      width: 32,
      height: 32,
      borderRadius: radius.lg,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: "rgba(255,45,111,0.22)",
      alignItems: "center",
      justifyContent: "center",
    },
    sectionTitle: { flex: 1, color: colors.fg, fontSize: 14, fontWeight: "800" },
    sectionHint: { color: colors.muted, fontSize: 11, fontWeight: "600" },
    searchField: { paddingHorizontal: 0, paddingTop: 0 },
    loadingBox: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.sm,
      paddingVertical: spacing.xl,
    },
    inlineLoading: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      paddingVertical: spacing.sm,
    },
    loadingText: { color: colors.muted, fontSize: 11.5, fontWeight: "600" },
    emptyBox: {
      alignItems: "center",
      gap: 4,
      paddingVertical: spacing.xl,
      paddingHorizontal: spacing.md,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.border,
      borderRadius: radius.lg,
    },
    emptyTitle: { color: colors.fg, fontSize: 13, fontWeight: "700", marginTop: 2 },
    emptyText: { color: colors.muted, fontSize: 11.5, textAlign: "center" },
    productRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      paddingVertical: spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    productInfo: { flex: 1, minWidth: 0 },
    productName: { color: colors.fg, fontSize: 13, fontWeight: "700" },
    productMeta: { color: colors.muted, fontSize: 10.5, marginTop: 2 },
    productPrice: {
      color: colors.fgSoft,
      fontSize: 11.5,
      fontWeight: "800",
      marginTop: 4,
    },
    productSide: { alignItems: "flex-start", gap: 6 },
    stockText: { fontSize: 10.5, fontWeight: "700" },
    addButton: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 3,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: radius.lg,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: "rgba(255,45,111,0.24)",
    },
    addButtonText: { color: colors.primary, fontSize: 10.5, fontWeight: "800" },
    disabled: { opacity: 0.45 },
    pressed: { opacity: 0.76 },
    cartLine: {
      backgroundColor: colors.surface2,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.sm,
      marginBottom: spacing.sm,
    },
    cartTop: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
    },
    cartName: { flex: 1, color: colors.fg, fontSize: 12, fontWeight: "700" },
    removeButton: {
      width: 26,
      height: 26,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cartBottom: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    cartUnitPrice: { color: colors.muted, fontSize: 10.5, fontWeight: "600", flexShrink: 1 },
    qtyBox: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.surface,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 6,
      paddingVertical: 3,
    },
    qtyButton: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
    },
    qtyValue: { color: colors.fg, fontSize: 11.5, fontWeight: "800", minWidth: 16, textAlign: "center" },
    lineTotal: { color: colors.fgSoft, fontSize: 11.5, fontWeight: "800", flexShrink: 1 },
    selectedCustomer: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      padding: spacing.sm,
      borderRadius: radius.lg,
      backgroundColor: colors.secondarySoft,
      borderWidth: 1,
      borderColor: "rgba(34,211,238,0.28)",
    },
    customerResult: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      paddingVertical: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    customerAvatar: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface2,
    },
    customerInfo: { flex: 1, minWidth: 0 },
    customerName: { color: colors.fg, fontSize: 12.5, fontWeight: "700" },
    customerPhone: { color: colors.muted, fontSize: 10.5, marginTop: 2 },
    selectText: { color: colors.primary, fontSize: 11, fontWeight: "800" },
    noCustomerText: {
      color: colors.muted,
      fontSize: 11,
      textAlign: "center",
      paddingVertical: spacing.sm,
    },
    newCustomerToggle: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      marginTop: spacing.sm,
      paddingVertical: 10,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    newCustomerToggleText: { color: colors.primary, fontSize: 11.5, fontWeight: "800" },
    newCustomerForm: {
      gap: spacing.sm,
      marginTop: spacing.sm,
      padding: spacing.sm,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    newCustomerTitle: { color: colors.fg, fontSize: 12.5, fontWeight: "800" },
    formActions: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      marginTop: 2,
    },
    formPrimary: {
      flex: 1,
      minHeight: 40,
      borderRadius: radius.lg,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    formPrimaryText: { color: "#0b0b12", fontSize: 12, fontWeight: "800" },
    formSecondary: {
      flex: 1,
      minHeight: 40,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    formSecondaryText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
    fieldLabel: {
      color: colors.muted,
      fontSize: 11.5,
      fontWeight: "700",
      marginBottom: spacing.sm,
    },
    chipRow: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: spacing.sm,
      marginBottom: spacing.md,
    },
    chip: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
    },
    chipActive: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
    },
    chipText: { color: colors.muted, fontSize: 11.5, fontWeight: "700" },
    chipTextActive: { color: colors.primary },
    discountNote: { color: colors.warning, fontSize: 10.5, marginTop: 4 },
    summaryCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      ...shadow.card,
    },
    summaryRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: spacing.sm,
    },
    summaryLabel: { color: colors.muted, fontSize: 12, fontWeight: "600" },
    summaryValue: { color: colors.fgSoft, fontSize: 12, fontWeight: "700" },
    kav: { flex: 1 },
    footer: {
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      backgroundColor: colors.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    footerTotal: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
    },
    footerTotalLabel: { color: colors.fg, fontSize: 13, fontWeight: "800" },
    footerTotalValue: { color: colors.primary, fontSize: 18, fontWeight: "900" },
    footerButton: { marginTop: 2 },
    clearCartBtn: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 3,
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: "rgba(248,113,113,0.3)",
      backgroundColor: colors.dangerBg,
    },
    clearCartText: { color: colors.danger, fontSize: 10.5, fontWeight: "800" },
  });
