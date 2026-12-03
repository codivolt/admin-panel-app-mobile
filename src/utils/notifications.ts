import type { Ionicons } from "@expo/vector-icons";

import type { Notification } from "../api/types";
import { toFaDigits } from "./format";

export type NotificationBadgeColor = "primary" | "info" | "warning" | "muted" | "success";

export const NOTIFICATION_TYPE_META: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap; badge: NotificationBadgeColor }
> = {
  new_order: { label: "سفارش جدید", icon: "receipt-outline", badge: "primary" },
  order_status: { label: "وضعیت سفارش", icon: "swap-horizontal-outline", badge: "info" },
  order_payment: { label: "پرداخت سفارش", icon: "wallet-outline", badge: "warning" },
  low_stock: { label: "کمبود موجودی", icon: "alert-circle-outline", badge: "warning" },
  system: { label: "سیستم", icon: "settings-outline", badge: "muted" },
};

export function notificationMeta(type?: string) {
  if (!type) return { label: "اعلان", icon: "notifications-outline" as const, badge: "muted" as NotificationBadgeColor };
  return NOTIFICATION_TYPE_META[type] ?? { label: "اعلان", icon: "notifications-outline" as const, badge: "muted" as NotificationBadgeColor };
}

export function isOrderNotification(notification: Notification): boolean {
  return Boolean(notification.orderId);
}

export function shortOrderCode(orderId?: string | null): string {
  return orderId ? orderId.slice(0, 8).toUpperCase() : "";
}

/** Persian relative time (no Intl.RelativeTimeFormat dependency). */
export function relativeTime(value: string): string {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return "";
  const minutes = Math.round((time - Date.now()) / 60_000);
  const abs = Math.abs(minutes);
  if (abs < 1) return "همین حالا";
  if (abs < 60) return `${toFaDigits(abs)} دقیقه ${minutes < 0 ? "پیش" : "بعد"}`;
  const hours = Math.round(abs / 60);
  if (hours < 24) return `${toFaDigits(hours)} ساعت ${minutes < 0 ? "پیش" : "بعد"}`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${toFaDigits(days)} روز ${minutes < 0 ? "پیش" : "بعد"}`;
  return fullDate(value);
}

export function fullDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return date.toLocaleString("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return date.toISOString().slice(0, 16).replace("T", " ");
  }
}
