import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import {
  deleteOrder,
  getOrder,
  getReceiptHistory,
  loadAuthedImage,
  updateOrderPaymentStatus,
  updateOrderStatus,
} from "../api/client";
import type { Order, ReceiptHistoryItem, ReceiptStatus } from "../api/types";
import { AdminHeader } from "../components/AdminHeader";
import { BottomSheetModal } from "../components/BottomSheetModal";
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

const QUICK_REJECT_REASONS = [
  "مبلغ فیش با مبلغ سفارش مطابقت ندارد",
  "تصویر فیش ناخوانا یا ناقص است",
  "اطلاعات فیش (شماره پیگیری/تاریخ) نامعتبر است",
  "این فیش قبلاً استفاده شده است",
];

function receiptStatusMeta(
  status: ReceiptStatus,
  colors: ThemeColors,
): { label: string; fg: string; bg: string } {
  if (status === "approved") {
    return { label: "تأیید شده", fg: colors.success, bg: colors.successBg };
  }
  if (status === "rejected") {
    return { label: "رد شده", fg: colors.danger, bg: colors.dangerBg };
  }
  return { label: "در انتظار بررسی", fg: colors.warning, bg: colors.warningBg };
}

function deadlineInfo(
  deadline?: string | null,
): { expired: boolean; text: string } | null {
  if (!deadline) return null;
  const end = new Date(deadline).getTime();
  if (Number.isNaN(end)) return null;
  const diff = end - Date.now();
  if (diff <= 0) {
    return { expired: true, text: "مهلت پرداخت این سفارش گذشته است" };
  }
  const totalHours = Math.floor(diff / 3_600_000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const remaining =
    days > 0
      ? `${toFaDigits(days)} روز و ${toFaDigits(hours)} ساعت`
      : `${toFaDigits(Math.max(totalHours, 1))} ساعت`;
  return { expired: false, text: `مهلت پرداخت: ${remaining} باقی مانده` };
}

function ReceiptThumb({
  url,
  onPress,
}: {
  url?: string | null;
  onPress?: (src: string) => void;
}) {
  const { colors } = useTheme();
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setSrc(null);
    setFailed(false);
    if (!url) return;
    (async () => {
      try {
        const loaded = await loadAuthedImage(url);
        if (active) setSrc(loaded);
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [url]);

  if (!url) {
    return (
      <View style={[thumbStyles.box, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
        <Ionicons name="image-outline" size={16} color={colors.muted} />
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => src && onPress?.(src)}
      accessibilityRole="button"
      accessibilityLabel="نمایش تصویر فیش"
      style={[thumbStyles.box, { backgroundColor: colors.surface2, borderColor: colors.border }]}
    >
      {src ? (
        <Image source={{ uri: src }} style={thumbStyles.image} resizeMode="cover" />
      ) : failed ? (
        <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
      ) : (
        <ActivityIndicator size="small" color={colors.muted} />
      )}
    </Pressable>
  );
}

const thumbStyles = StyleSheet.create({
  box: {
    width: 50,
    height: 50,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  image: { width: "100%", height: "100%" },
});

export function OrderDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  const { id } = (route.params ?? {}) as { id: string };
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { height: windowHeight } = useWindowDimensions();

  const [order, setOrder] = useState<Order | null>(null);
  const [history, setHistory] = useState<ReceiptHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<"status" | "payment" | "delete" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmApprove, setConfirmApprove] = useState(false);
  const [rejectMode, setRejectMode] = useState(false);
  const [reason, setReason] = useState("");
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [viewer, setViewer] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [receiptFailed, setReceiptFailed] = useState(false);

  const latestUrl =
    history[0]?.receiptImageUrl ?? order?.receiptImageUrl ?? null;

  const load = async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "refresh") setRefreshing(true);
    else setLoading(true);
    try {
      const [orderResult, historyResult] = await Promise.allSettled([
        getOrder(id),
        getReceiptHistory(id),
      ]);
      if (orderResult.status !== "fulfilled") {
        notifyError(orderResult.reason);
        return;
      }
      setOrder(orderResult.value);
      setHistory(
        historyResult.status === "fulfilled" && Array.isArray(historyResult.value)
          ? historyResult.value
          : [],
      );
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
    if (!latestUrl) return;
    (async () => {
      try {
        const src = await loadAuthedImage(latestUrl);
        if (active) setReceipt(src);
      } catch {
        if (active) setReceiptFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [latestUrl]);

  useEffect(() => {
    if (order?.paymentStatus === "paid" || order?.rejectionReason) {
      setConfirmApprove(false);
      setRejectMode(false);
      setReason("");
    }
  }, [order?.paymentStatus, order?.rejectionReason]);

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

  const confirmStatus = (next: string) => {
    if (!order || next === order.status || busy) return;
    const label = ORDER_STATUS_LABELS[next] ?? next;
    Alert.alert("تغییر وضعیت سفارش", `وضعیت سفارش به «${label}» تغییر کند؟`, [
      { text: "انصراف", style: "cancel" },
      {
        text: "تأیید",
        style: next === "cancelled" ? "destructive" : "default",
        onPress: () => void changeStatus(next),
      },
    ]);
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
      try {
        setHistory(await getReceiptHistory(order.id));
      } catch {
        // history is supplementary; keep the current list
      }
      setConfirmApprove(false);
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
  const paymentLabel =
    order.channel === "pos"
      ? order.paymentMethod === "card"
        ? "کارتخوان"
        : order.paymentMethod === "cash"
          ? "نقدی"
          : "نامشخص"
      : order.paymentMethod
        ? PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod
        : "نامشخص";
  const isPaid = paymentStatus === "paid";
  const latestReceipt: ReceiptHistoryItem | null =
    history.length > 0
      ? history[0]
      : order.receiptImageUrl
        ? {
            id: "current",
            receiptImageUrl: order.receiptImageUrl,
            status: isPaid
              ? "approved"
              : order.rejectionReason
                ? "rejected"
                : "pending",
            rejectionReason: order.rejectionReason,
            createdAt: order.updatedAt ?? order.createdAt,
          }
        : null;
  const canReviewReceipt =
    !!latestReceipt && !isPaid && latestReceipt.status === "pending";
  const latestMeta = latestReceipt
    ? receiptStatusMeta(latestReceipt.status, colors)
    : null;
  const deadline = deadlineInfo(order.receiptDeadline);
  const visibleHistory =
    historyExpanded || history.length <= 3 ? history : history.slice(0, 3);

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
            <Text style={styles.summaryCode} numberOfLines={1}>
              #{shortOrderId(order)}
            </Text>
            <Badge
              label={ORDER_STATUS_LABELS[order.status] ?? order.status}
              color={ORDER_STATUS_BADGE[order.status] ?? "muted"}
            />
            {order.channel === "pos" ? (
              <Badge label="فروش حضوری" color="info" />
            ) : null}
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
                {paymentLabel}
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
            <Text style={[styles.rowValue, styles.rowValueLtr]}>
              {customerPhone ? toFaDigits(customerPhone) : "—"}
            </Text>
          </View>
          {order.store?.name ? (
            <View style={styles.row}>
              <Text style={styles.rowLabel}>مغازه</Text>
              <Text style={styles.rowValue}>{order.store.name}</Text>
            </View>
          ) : null}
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
                  onPress={() => confirmStatus(key)}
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

          <View style={styles.receiptBox}>
            <View style={styles.receiptHead}>
              <Text style={styles.receiptLabel}>
                {order.channel === "pos" ? "پرداخت" : "پرداخت و فیش"}
              </Text>
              {latestMeta ? (
                <View style={[styles.receiptStatusPill, { backgroundColor: latestMeta.bg }]}>
                  <View style={[styles.summaryDot, { backgroundColor: latestMeta.fg }]} />
                  <Text style={[styles.receiptStatusText, { color: latestMeta.fg }]}>
                    {latestMeta.label}
                  </Text>
                </View>
              ) : null}
            </View>

            {!isPaid && deadline ? (
              <View
                style={[
                  styles.deadlineBox,
                  {
                    backgroundColor: deadline.expired ? colors.dangerBg : colors.warningBg,
                    borderColor: deadline.expired ? colors.danger : colors.warning,
                  },
                ]}
              >
                <Ionicons
                  name={deadline.expired ? "alert-circle-outline" : "time-outline"}
                  size={14}
                  color={deadline.expired ? colors.danger : colors.warning}
                />
                <Text
                  style={[
                    styles.deadlineText,
                    { color: deadline.expired ? colors.danger : colors.warning },
                  ]}
                >
                  {deadline.text}
                  {order.receiptDeadline
                    ? ` (تا ${formatOrderDate(order.receiptDeadline)})`
                    : ""}
                </Text>
              </View>
            ) : null}

            {latestReceipt ? (
              <>
                <Pressable
                  onPress={() => receipt && setViewer(receipt)}
                  accessibilityRole="button"
                  accessibilityLabel="نمایش بزرگ‌نمایی فیش"
                  style={styles.receiptPreview}
                >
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
                </Pressable>

                <View style={styles.receiptMetaRow}>
                  <Text style={styles.receiptMetaText}>
                    ارسال: {formatOrderDate(latestReceipt.createdAt)}
                  </Text>
                  {latestReceipt.reviewedAt ? (
                    <Text style={styles.receiptMetaText}>
                      بررسی: {formatOrderDate(latestReceipt.reviewedAt)}
                    </Text>
                  ) : null}
                  {history.length > 1 ? (
                    <Text style={styles.receiptMetaText}>
                      {toFaDigits(history.length)} فیش ارسال شده
                    </Text>
                  ) : null}
                </View>

                {latestReceipt.status === "rejected" && latestReceipt.rejectionReason ? (
                  <View style={styles.rejectionBox}>
                    <Text style={styles.rejectionTitle}>دلیل رد فیش</Text>
                    <Text style={styles.rejectionText}>{latestReceipt.rejectionReason}</Text>
                  </View>
                ) : null}

                {isPaid ? (
                  <View style={styles.paidBanner}>
                    <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                    <Text style={styles.paidBannerText}>پرداخت این سفارش تأیید شده است.</Text>
                  </View>
                ) : null}

                {canReviewReceipt ? (
                  confirmApprove ? (
                    <View style={styles.approveConfirm}>
                      <Text style={styles.confirmText}>
                        مبلغ {formatPrice(total)} تومان تأیید و وضعیت پرداخت «پرداخت شده» ثبت شود؟
                      </Text>
                      <View style={styles.receiptActions}>
                        <Pressable
                          style={[styles.receiptBtn, { backgroundColor: colors.success, borderColor: colors.success }]}
                          onPress={() => changePayment("paid")}
                          disabled={busy !== null}
                        >
                          {busy === "payment" ? (
                            <ActivityIndicator size="small" color="#fff" />
                          ) : (
                            <Text style={[styles.receiptBtnText, { color: "#fff" }]}>
                              بله، تأیید می‌کنم
                            </Text>
                          )}
                        </Pressable>
                        <Pressable
                          style={[styles.receiptBtn, { backgroundColor: colors.surface2, borderColor: colors.border }]}
                          onPress={() => setConfirmApprove(false)}
                          disabled={busy !== null}
                        >
                          <Text style={[styles.receiptBtnText, { color: colors.muted }]}>
                            انصراف
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : rejectMode ? (
                    <View style={styles.rejectForm}>
                      <View style={styles.quickReasons}>
                        {QUICK_REJECT_REASONS.map((item) => (
                          <Pressable
                            key={item}
                            onPress={() => setReason(item)}
                            style={[
                              styles.quickReasonChip,
                              reason === item && styles.quickReasonChipActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.quickReasonText,
                                reason === item && styles.quickReasonTextActive,
                              ]}
                            >
                              {item}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                      <TextInput
                        style={styles.reasonInput}
                        placeholder="دلیل رد فیش را برای مشتری بنویسید…"
                        value={reason}
                        onChangeText={setReason}
                        multiline
                      />
                      <View style={styles.receiptActions}>
                        <Pressable
                          style={[
                            styles.receiptBtn,
                            {
                              backgroundColor: colors.dangerBg,
                              borderColor: colors.danger,
                              opacity: reason.trim() ? 1 : 0.5,
                            },
                          ]}
                          onPress={() => changePayment("unpaid", reason.trim())}
                          disabled={!reason.trim() || busy !== null}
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
                          disabled={busy !== null}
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
                        onPress={() => setConfirmApprove(true)}
                        disabled={busy !== null}
                      >
                        <Ionicons name="checkmark-circle-outline" size={15} color={colors.success} />
                        <Text style={[styles.receiptBtnText, { color: colors.success }]}>
                          تأیید پرداخت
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
              </>
            ) : (
              <View style={styles.receiptEmpty}>
                <Ionicons name="document-text-outline" size={20} color={colors.muted} />
                <Text style={styles.receiptErrorText}>
                  {order.channel === "pos"
                    ? "این سفارش فروش حضوری است و فیش پرداخت ندارد."
                    : "هنوز فیشی برای این سفارش بارگذاری نشده است."}
                </Text>
              </View>
            )}

            {history.length > 1 ? (
              <View style={styles.historyBox}>
                <View style={styles.historyHead}>
                  <Text style={styles.historyTitle}>تاریخچه فیش‌ها</Text>
                  {history.length > 3 ? (
                    <Pressable onPress={() => setHistoryExpanded((value) => !value)}>
                      <Text style={styles.historyToggle}>
                        {historyExpanded
                          ? "نمایش کمتر"
                          : `نمایش همه (${toFaDigits(history.length - 3)} مورد بیشتر)`}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
                {visibleHistory.map((item) => {
                  const meta = receiptStatusMeta(item.status, colors);
                  return (
                    <View key={item.id} style={styles.historyRow}>
                      <ReceiptThumb url={item.receiptImageUrl} onPress={setViewer} />
                      <View style={{ flex: 1 }}>
                        <View style={styles.historyMetaRow}>
                          <View style={[styles.receiptStatusPill, { backgroundColor: meta.bg }]}>
                            <View style={[styles.summaryDot, { backgroundColor: meta.fg }]} />
                            <Text style={[styles.receiptStatusText, { color: meta.fg }]}>
                              {meta.label}
                            </Text>
                          </View>
                          <Text style={styles.historyDate}>
                            {formatOrderDate(item.createdAt)}
                          </Text>
                        </View>
                        {item.rejectionReason ? (
                          <Text style={styles.historyReason}>{item.rejectionReason}</Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </View>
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

      <BottomSheetModal
        visible={!!viewer}
        onClose={() => setViewer(null)}
        title="فیش پرداخت"
        subtitle="پیش‌نمایش تصویر فیش"
        icon="image-outline"
        scrollable={false}
        contentContainerStyle={{ paddingBottom: spacing.md }}
      >
        {viewer ? (
          <View style={styles.viewerFrame}>
            <Image
              source={{ uri: viewer }}
              style={[styles.viewerImage, { height: Math.min(windowHeight * 0.58, 460) }]}
              resizeMode="contain"
            />
          </View>
        ) : null}
      </BottomSheetModal>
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
      gap: spacing.sm,
    },
    summaryCode: {
      color: colors.fgSoft,
      fontSize: 13,
      fontWeight: "900",
      flexShrink: 1,
      minWidth: 0,
    },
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
      flexDirection: "row-reverse",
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
    rowValue: { color: colors.fgSoft, fontSize: 12, fontWeight: "700", textAlign: "right" },
    rowValueLtr: { textAlign: "left", writingDirection: "ltr" },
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
      flexDirection: "row-reverse",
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

    receiptHead: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    receiptStatusPill: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radius.full,
    },
    receiptStatusText: { fontSize: 10, fontWeight: "800" },
    deadlineBox: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: radius.lg,
      borderWidth: 1,
    },
    deadlineText: {
      flex: 1,
      fontSize: 10.5,
      fontWeight: "700",
      lineHeight: 16,
      textAlign: "right",
    },
    receiptPreview: { borderRadius: radius.lg, overflow: "hidden" },
    receiptMetaRow: {
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      gap: 10,
    },
    receiptMetaText: { color: colors.muted, fontSize: 10, fontWeight: "600" },
    paidBanner: {
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 5,
      padding: spacing.sm,
      borderRadius: radius.lg,
      backgroundColor: colors.successBg,
    },
    paidBannerText: { color: colors.success, fontSize: 11, fontWeight: "700" },
    approveConfirm: {
      padding: spacing.sm,
      borderRadius: radius.lg,
      backgroundColor: colors.successBg,
      borderWidth: 1,
      borderColor: colors.success,
      gap: spacing.sm,
    },
    quickReasons: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 6 },
    quickReasonChip: {
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    quickReasonChipActive: {
      borderColor: colors.danger,
      backgroundColor: colors.dangerBg,
    },
    quickReasonText: { color: colors.muted, fontSize: 9.5, fontWeight: "700" },
    quickReasonTextActive: { color: colors.danger },
    receiptEmpty: {
      height: 90,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    historyBox: {
      marginTop: spacing.sm,
      paddingTop: spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      gap: spacing.sm,
    },
    historyHead: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
    },
    historyTitle: { color: colors.muted, fontSize: 11, fontWeight: "800" },
    historyToggle: { color: colors.primary, fontSize: 10.5, fontWeight: "700" },
    historyRow: {
      flexDirection: "row-reverse",
      alignItems: "flex-start",
      gap: spacing.sm,
      padding: spacing.sm,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    historyMetaRow: {
      flexDirection: "row-reverse",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 6,
    },
    historyDate: { color: colors.muted, fontSize: 9.5, fontWeight: "600" },
    historyReason: {
      color: colors.danger,
      fontSize: 10.5,
      lineHeight: 16,
      marginTop: 4,
      textAlign: "right",
    },
    viewerFrame: {
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      overflow: "hidden",
    },
    viewerImage: { width: "100%" },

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
  });
