import type { Order } from "../api/types";
import { formatPrice, toFaDigits } from "./format";

export type BadgeColor = "success" | "warning" | "danger" | "info" | "primary" | "muted";

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: "در انتظار",
  processing: "در حال پردازش",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
  failed: "ناموفق",
};

export const ORDER_STATUS_BADGE: Record<string, BadgeColor> = {
  pending: "warning",
  processing: "info",
  shipped: "primary",
  delivered: "success",
  cancelled: "danger",
  failed: "danger",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  unpaid: "پرداخت نشده",
  paid: "پرداخت شده",
  refunded: "بازگشت وجه",
};

export const PAYMENT_STATUS_BADGE: Record<string, BadgeColor> = {
  unpaid: "warning",
  paid: "success",
  refunded: "muted",
};

/** Order statuses an admin can pick from, in flow order. */
export const ORDER_STATUS_FLOW = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export const PAYMENT_STATUS_FLOW = ["unpaid", "paid", "refunded"] as const;

export const NEXT_ORDER_STATUS: Record<string, string> = {
  pending: "processing",
  processing: "shipped",
  shipped: "delivered",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  card_to_card: "کارت به کارت",
  online: "پرداخت آنلاین",
  gateway: "درگاه پرداخت",
  cash: "پرداخت در محل",
  cod: "پرداخت در محل",
};

export function shortOrderId(order: Pick<Order, "id" | "orderCode">): string {
  const code = order.orderCode?.trim();
  return code && code.length ? code : order.id.slice(0, 8).toUpperCase();
}

export function orderCustomerName(order: Order): string {
  const fullName =
    order.customerName?.trim() ||
    [order.user?.firstName, order.user?.lastName].filter(Boolean).join(" ").trim();
  return fullName || "مشتری";
}

export function orderCustomerPhone(order: Order): string | null {
  return order.customerPhone || order.user?.phone || null;
}

export function orderItemsCount(order: Order): number {
  return (order.items ?? []).reduce((sum, item) => sum + (item.quantity ?? 0), 0);
}

export function orderAmount(order: Order): number {
  return order.totalAmount ?? order.total ?? 0;
}

export function formatOrderDate(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const day = date.toLocaleDateString("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const time = date.toLocaleTimeString("fa-IR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${day} – ${time}`;
}

export function compactPrice(value: number): string {
  if (value >= 1_000_000_000) {
    return `${toFaDigits((value / 1_000_000_000).toFixed(1))} میلیارد`;
  }
  if (value >= 1_000_000) {
    return `${toFaDigits(Math.round(value / 1_000_000))} میلیون`;
  }
  return formatPrice(value);
}
