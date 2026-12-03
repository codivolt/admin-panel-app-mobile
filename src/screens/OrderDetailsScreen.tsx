import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import {
  deleteOrder,
  getOrder,
  loadAuthedImage,
  updateOrderPaymentStatus,
  updateOrderStatus,
} from "../api/client";
import type { Order } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { ListActionButton } from "../components/ListActionButton";
import { Badge } from "../components/Badge";
import { notifyError, toast } from "../components/Toast";
import { Text, TextInput } from "../components/Typography";
import { useTheme } from "../context/ThemeContext";
import type { RootStackParamList } from "../navigation/types";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { formatPrice, toFaDigits } from "../utils/format";
import {
  ORDER_STATUS_BADGE,
  ORDER_STATUS_FLOW,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_BADGE,
  PAYMENT_STATUS_FLOW,
  PAYMENT_STATUS_LABELS,
  formatOrderDate,
  orderAmount,
  orderCustomerName,
  orderCustomerPhone,
  shortOrderId,
} from "../utils/orders";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function OrderDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  const { id } = (route.params ?? {}) as { id: string };
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<"status" | "payment" | "delete" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [rejectMode, setRejectMode] = useState(false);
  const [reason, setReason] = useState("");
  const [receipt, setReceipt] = useState<string | null>(null);
  const [receiptFailed, setReceiptFailed] = useState(false);

  const load = async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "refresh") setRefreshing(true);
    else setLoading(true);
    try {
      setOrder(await getOrder(id));
    } catch (error) {
      notifyError(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  useEffect(() => {
    let active = true;
    setReceiptFailed(false);
    setReceipt(null);
    if (!order?.receiptImageUrl) return;
    (async () => {
      try {
        const src = await loadAuthedImage(order.receiptImageUrl);
        if (active) setReceipt(src);
      } catch {
        if (active) setReceiptFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [order?.receiptImageUrl]);

  const changeStatus = async (next: string) => {
    if (!order || next === order.status || busy) return;
    setBusy("status");
    try {
      const updated = await updateOrderStatus(order.id, next);
      setOrder({ ...order, ...updated });
      toast.success(`وضعیت سفارش به «${ORDER_STATUS_LABELS[next]}» تغییر کرد`);
    } catch (error) {
      notifyError(error);
    } finally {
      setBusy(null);
    }
  };

  const changePayment = async (next: string, rejectionReason?: string) => {
    if (!order || busy) return;
    setBusy("payment");
    try {
      const updated = await updateOrderPaymentStatus(
        order.id,
        next,
        rejectionReason,
      );
      setOrder({ ...order, ...updated });
      setRejectMode(false);
      setReason("");
      toast.success(
        rejectionReason
          ? "فیش پرداخت رد شد"
          : `وضعیت پرداخت به «${PAYMENT_STATUS_LABELS[next] ?? next}» تغییر کرد`,
      );
    } catch (error) {
      notifyError(error);
    } finally {
      setBusy(null);
    }
  };

  const removeOrder = async () => {
    if (!order || busy) return;
    setBusy("delete");
    try {
      await deleteOrder(order.id);
      toast.success("سفارش حذف شد");
      navigation.goBack();
    } catch (error) {
      notifyError(error);
      setBusy(null);
    }
  };

  const header = (
    <AdminHeader
      title="جزئیات سفارش"
      subtitle={order ? `#${shortOrderId(order)}` : "در حال بارگذاری…"}
      icon="receipt"
    />
  );

  if (loading && !order) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>در حال دریافت سفارش…</Text>
        </View>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.loadingBox}>
          <Ionicons name="alert-circle-outline" size={26} color={colors.danger} />
          <Text style={styles.loadingText}>سفارش پیدا نشد.</Text>
          <Pressable style={styles.retryBtn} onPress={() => load()}>
            <Text style={styles.retryText}>تلاش دوباره</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const paymentStatus = order.paymentStatus ?? "unpaid";
  const customerPhone = orderCustomerPhone(order);
  const items = order.items ?? [];
  const itemsTotal = items.reduce(
    (sum, item) => sum + (item.totalPrice ?? item.unitPrice * item.quantity),
    0,
  );
  const deliveryPrice = order.deliveryPrice ?? 0;
  const total = orderAmount(order) || itemsTotal + deliveryPrice;
  const canReviewReceipt = !!order.receiptImageUrl && paymentStatus !== "paid";

  return (
    <View style={styles.screen}>
      {header}
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load("refresh")}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <LinearGradient
          colors={[colors.heroFrom, colors.heroMid, colors.heroTo]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.summaryCard}
        >
          <View style={styles.summaryTop}>
            <Text style={styles.summaryCode}>#{shortOrderId(order)}</Text>
            <Badge
              label={ORDER_STATUS_LABELS[order.status] ?? order.status}
              color={ORDER_STATUS_BADGE[order.status] ?? "muted"}
            />
          </View>
          <Text style={styles.summaryTotal}>{formatPrice(total)} تومان</Text>
          <Text style={styles.summaryDate}>
            ثبت شده در {formatOrderDate(order.createdAt)}
          </Text>
          <View style={styles.summaryChips}>
            <View style={styles.summaryChip}>
              <View
                style={[
                  styles.summaryDot,
                  { backgroundColor: PAYMENT_STATUS_BADGE[paymentStatus] === "success" ? colors.success : colors.warning },
                ]}
              />
              <Text style={styles.summaryChipText}>
                {PAYMENT_STATUS_LABELS[paymentStatus] ?? paymentStatus}
              </Text>
            </View>
            <View style={styles.summaryChip}>
              <Ionicons name="cube-outline" size={11} color={colors.secondary} />
              <Text style={styles.summaryChipText}>
                {toFaDigits(items.length)} قلم کالا
              </Text>
            </View>
            <View style={styles.summaryChip}>
              <Ionicons name="card-outline" size={11} color={colors.muted} />
              <Text style={styles.summaryChipText}>
                {order.paymentMethod
                  ? PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod
                  : "نامشخص"}
              </Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="person-outline" size={16} color={colors.primary} />
            <Text style={styles.sectionTitle}>مشتری و آدرس</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>نام</Text>
            <Text style={styles.rowValue}>{orderCustomerName(order)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>موبایل</Text>
            <Text style={styles.rowValue}>
              {customerPhone ? toFaDigits(customerPhone) : "—"}
            </Text>
          </View>
          <View style={[styles.row, styles.rowLast]}>
            <Text style={styles.rowLabel}>آدرس</Text>
            <Text style={[styles.rowValue, styles.rowValueWrap]}>
              {order.customerAddress || "—"}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="git-branch-outline" size={16} color={colors.secondary} />
            <Text style={styles.sectionTitle}>وضعیت سفارش</Text>
            {busy === "status" ? (
              <ActivityIndicator size="small" color={colors.secondary} />
            ) : null}
          </View>
          <View style={styles.optionGrid}>
            {ORDER_STATUS_FLOW.map((key) => {
              const active = order.status === key;
              const tone =
                key === "cancelled" ? colors.danger : key === "delivered" ? colors.success : colors.primary;
              return (
                <Pressable
                  key={key}
                  onPress={() => changeStatus(key)}
                  disabled={busy !== null}
                  style={[
                    styles.option,
                    active && { backgroundColor: colors.primarySoft, borderColor: tone },
                  ]}
                >
                  <Text style={[styles.optionText, active && { color: tone }]}>
                    {ORDER_STATUS_LABELS[key]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="wallet-outline" size={16} color={colors.success} />
            <Text style={styles.sectionTitle}>وضعیت پرداخت</Text>
            {busy === "payment" ? (
              <ActivityIndicator size="small" color={colors.success} />
            ) : null}
          </View>
          <View style={styles.optionGrid}>
            {PAYMENT_STATUS_FLOW.map((key) => {
              const active = paymentStatus === key;
              const tone =
                key === "paid"
                  ? colors.success
                  : key === "refunded"
                    ? colors.muted
                    : colors.warning;
              return (
                <Pressable
                  key={key}
                  onPress={() => changePayment(key)}
                  disabled={busy !== null}
                  style={[
                    styles.option,
                    active && { backgroundColor: colors.surface2, borderColor: tone },
                  ]}
                >
                  <Text style={[styles.optionText, active && { color: tone }]}>
                    {PAYMENT_STATUS_LABELS[key]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {order.rejectionReason ? (
            <View style={styles.rejectionBox}>
              <Text style={styles.rejectionTitle}>دلیل رد فیش</Text>
              <Text style={styles.rejectionText}>{order.rejectionReason}</Text>
            </View>
          ) : null}

          {order.receiptImageUrl ? (
            <View style={styles.receiptBox}>
              <Text style={styles.receiptLabel}>فیش پرداخت مشتری</Text>
              {receipt ? (
                <Image source={{ uri: receipt }} style={styles.receiptImage} resizeMode="contain" />
              ) : receiptFailed ? (
                <View style={styles.receiptError}>
                  <Ionicons name="image-outline" size={20} color={colors.danger} />
                  <Text style={styles.receiptErrorText}>تصویر فیش بارگذاری نشد</Text>
                </View>
              ) : (
                <View style={styles.receiptError}>
                  <ActivityIndicator size="small" color={colors.muted} />
                  <Text style={styles.receiptErrorText}>در حال بارگذاری فیش…</Text>
                </View>
              )}

              {canReviewReceipt ? (
                rejectMode ? (
                  <View style={styles.rejectForm}>
                    <TextInput
                      style={styles.reasonInput}
                      placeholder="دلیل رد فیش را بنویسید…"
                      value={reason}
                      onChangeText={setReason}
                      multiline
                    />
                    <View style={styles.receiptActions}>
                      <Pressable
                        style={[styles.receiptBtn, { backgroundColor: colors.dangerBg, borderColor: colors.danger }]}
                        onPress={() => {
                          if (!reason.trim()) {
                            toast.error("دلیل رد فیش را بنویسید");
                            return;
                          }
                          changePayment("unpaid", reason.trim());
                        }}
                        disabled={busy !== null}
                      >
                        <Text style={[styles.receiptBtnText, { color: colors.danger }]}>
                          ثبت رد فیش
                        </Text>
                      </Pressable>
                      <Pressable
                        style={[styles.receiptBtn, { backgroundColor: colors.surface2, borderColor: colors.border }]}
                        onPress={() => {
                          setRejectMode(false);
                          setReason("");
                        }}
                      >
                        <Text style={[styles.receiptBtnText, { color: colors.muted }]}>
                          انصراف
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <View style={styles.receiptActions}>
                    <Pressable
                      style={[styles.receiptBtn, { backgroundColor: colors.successBg, borderColor: colors.success }]}
                      onPress={() => changePayment("paid")}
                      disabled={busy !== null}
                    >
                      <Ionicons name="checkmark-circle-outline" size={15} color={colors.success} />
                      <Text style={[styles.receiptBtnText, { color: colors.success }]}>
                        تأیید فیش
                      </Text>
                    </Pressable>
                    <Pressable
                      style={[styles.receiptBtn, { backgroundColor: colors.dangerBg, borderColor: colors.danger }]}
                      onPress={() => setRejectMode(true)}
                      disabled={busy !== null}
                    >
                      <Ionicons name="close-circle-outline" size={15} color={colors.danger} />
                      <Text style={[styles.receiptBtnText, { color: colors.danger }]}>
                        رد فیش
                      </Text>
                    </Pressable>
                  </View>
                )
              ) : null}
            </View>
          ) : null}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="bag-handle-outline" size={16} color={colors.accent} />
            <Text style={styles.sectionTitle}>اقلام سفارش</Text>
          </View>

          {items.map((item) => (
            <View key={item.id ?? item.productId ?? item.productNameSnapshot} style={styles.itemRow}>
              <View style={styles.itemQty}>
                <Text style={styles.itemQtyText}>{toFaDigits(item.quantity)}×</Text>
              </View>
              <View style={styles.itemBody}>
                <Text style={styles.itemName} numberOfLines={2}>
                  {item.productNameSnapshot || item.productName || "کالا"}
                </Text>
                <Text style={styles.itemPrice}>
                  {formatPrice(item.unitPrice)} تومان
                </Text>
              </View>
              <Text style={styles.itemTotal}>
                {formatPrice(item.totalPrice ?? item.unitPrice * item.quantity)}
              </Text>
            </View>
          ))}

          <View style={styles.totals}>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>جمع کالاها</Text>
              <Text style={styles.rowValue}>{formatPrice(itemsTotal)} تومان</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>هزینه ارسال</Text>
              <Text style={styles.rowValue}>
                {deliveryPrice ? `${formatPrice(deliveryPrice)} تومان` : "رایگان"}
              </Text>
            </View>
            <View style={[styles.row, styles.rowLast]}>
              <Text style={[styles.rowLabel, styles.totalLabel]}>مبلغ کل</Text>
              <Text style={[styles.rowValue, styles.totalValue]}>
                {formatPrice(total)} تومان
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="trash-outline" size={16} color={colors.danger} />
            <Text style={styles.sectionTitle}>حذف سفارش</Text>
          </View>
          {confirmDelete ? (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmText}>
                این سفارش برای همیشه حذف می‌شود. مطمئن هستید؟
              </Text>
              <View style={styles.receiptActions}>
                <Pressable
                  style={[styles.receiptBtn, { backgroundColor: colors.danger, borderColor: colors.danger }]}
                  onPress={removeOrder}
                  disabled={busy !== null}
                >
                  {busy === "delete" ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={[styles.receiptBtnText, { color: "#fff" }]}>
                      بله، حذف کن
                    </Text>
                  )}
                </Pressable>
                <Pressable
                  style={[styles.receiptBtn, { backgroundColor: colors.surface2, borderColor: colors.border }]}
                  onPress={() => setConfirmDelete(false)}
                  disabled={busy !== null}
                >
                  <Text style={[styles.receiptBtnText, { color: colors.muted }]}>
                    انصراف
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <ListActionButton icon="trash-outline" label="حذف سفارش" tone="danger" onPress={() => setConfirmDelete(true)} />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { padding: spacing.lg, paddingBottom: 110, gap: spacing.md },
    loadingBox: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.sm },
    loadingText: { color: colors.muted, fontSize: 12.5, fontWeight: "600" },
    retryBtn: {
      marginTop: spacing.sm,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: radius.full,
      backgroundColor: colors.primarySoft,
    },
    retryText: { color: colors.primary, fontSize: 12, fontWeight: "800" },

    summaryCard: {
      borderRadius: radius.xxl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      overflow: "hidden",
      ...shadow.card,
    },
    summaryTop: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
    },
    summaryCode: { color: colors.fgSoft, fontSize: 13, fontWeight: "900" },
    summaryTotal: {
      color: colors.fg,
      fontSize: 24,
      fontWeight: "900",
      marginTop: spacing.sm,
      textAlign: "right",
    },
    summaryDate: { color: colors.muted, fontSize: 11, marginTop: 3, textAlign: "right" },
    summaryChips: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: 6,
      marginTop: spacing.md,
    },
    summaryChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: radius.md,
      backgroundColor: colors.heroChipBg,
      borderWidth: 1,
      borderColor: colors.heroChipBorder,
    },
    summaryDot: { width: 5, height: 5, borderRadius: 3 },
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
      marginBottom: spacing.sm,
    },
    sectionTitle: { flex: 1, color: colors.fg, fontSize: 13.5, fontWeight: "800" },

    row: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.md,
      paddingVertical: 7,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    rowLast: { borderBottomWidth: 0 },
    rowLabel: { color: colors.muted, fontSize: 11.5, fontWeight: "700" },
    rowValue: { color: colors.fgSoft, fontSize: 12, fontWeight: "700", textAlign: "left" },
    rowValueWrap: { flex: 1, textAlign: "right", lineHeight: 19 },

    optionGrid: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 6 },
    option: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: radius.full,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    optionText: { color: colors.muted, fontSize: 11, fontWeight: "700" },

    rejectionBox: {
      marginTop: spacing.sm,
      padding: spacing.sm,
      borderRadius: radius.lg,
      backgroundColor: colors.dangerBg,
      borderWidth: 1,
      borderColor: "rgba(248,113,113,0.35)",
    },
    rejectionTitle: { color: colors.danger, fontSize: 11, fontWeight: "800", textAlign: "right" },
    rejectionText: {
      color: colors.fgSoft,
      fontSize: 11.5,
      lineHeight: 18,
      marginTop: 3,
      textAlign: "right",
    },

    receiptBox: { marginTop: spacing.md, gap: 8 },
    receiptLabel: { color: colors.muted, fontSize: 11.5, fontWeight: "700", textAlign: "right" },
    receiptImage: {
      width: "100%",
      height: 220,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
    },
    receiptError: {
      height: 90,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    receiptErrorText: { color: colors.muted, fontSize: 11, fontWeight: "600" },
    receiptActions: { flexDirection: "row-reverse", gap: spacing.sm, marginTop: spacing.sm },
    receiptBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingVertical: 9,
      borderRadius: radius.md,
      borderWidth: 1,
    },
    receiptBtnText: { fontSize: 11.5, fontWeight: "800" },
    rejectForm: { marginTop: spacing.sm, gap: spacing.sm },
    reasonInput: {
      minHeight: 74,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.sm,
      fontSize: 12.5,
      textAlignVertical: "top",
      textAlign: "right",
    },

    itemRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: spacing.sm,
      paddingVertical: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    itemQty: {
      minWidth: 34,
      paddingHorizontal: 6,
      paddingVertical: 3,
      borderRadius: radius.sm,
      backgroundColor: colors.surface2,
      alignItems: "center",
    },
    itemQtyText: { color: colors.secondary, fontSize: 10.5, fontWeight: "800" },
    itemBody: { flex: 1 },
    itemName: { color: colors.fgSoft, fontSize: 12, fontWeight: "700", textAlign: "right" },
    itemPrice: { color: colors.muted, fontSize: 10.5, marginTop: 2, textAlign: "right" },
    itemTotal: { color: colors.fg, fontSize: 11.5, fontWeight: "800" },

    totals: { marginTop: spacing.sm },
    totalLabel: { color: colors.fg, fontWeight: "800", fontSize: 12.5 },
    totalValue: { color: colors.primary, fontWeight: "900", fontSize: 13.5 },

    confirmBox: { gap: spacing.sm },
    confirmText: { color: colors.fgSoft, fontSize: 12, lineHeight: 19, textAlign: "right" },
    deleteBtn: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 10,
      borderRadius: radius.md,
      backgroundColor: colors.dangerBg,
      borderWidth: 1,
      borderColor: "rgba(248,113,113,0.35)",
    },
    deleteText: { color: colors.danger, fontSize: 12, fontWeight: "800" },
  });
