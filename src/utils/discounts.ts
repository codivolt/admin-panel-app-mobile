import type { Discount } from "../api/types";
import { formatPrice, toFaDigits } from "./format";

export const DISCOUNT_STATUS_META: Record<
  string,
  { label: string; badge: "success" | "muted" | "danger" | "warning" }
> = {
  active: { label: "فعال", badge: "success" },
  inactive: { label: "غیرفعال", badge: "muted" },
  expired: { label: "منقضی", badge: "danger" },
  used_up: { label: "تمام شده", badge: "warning" },
};

export const DISCOUNT_TYPE_LABELS: Record<string, string> = {
  percent: "درصدی",
  fixed: "مبلغ ثابت",
};

export function discountTypeText(discount: Discount): string {
  return discount.type === "fixed"
    ? `${formatPrice(discount.value)} تومان`
    : `${toFaDigits(discount.value)}٪`;
}

export function discountUsageText(discount: Discount): string {
  const used = toFaDigits(discount.usedCount ?? 0);
  return discount.usageLimit
    ? `${used} / ${toFaDigits(discount.usageLimit)}`
    : `${used} / ∞`;
}
