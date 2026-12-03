import type { Ionicons } from "@expo/vector-icons";

import type { PaymentAccount, PaymentAccountType } from "../api/types";

export const PAYMENT_TYPES: PaymentAccountType[] = [
  "card_to_card",
  "sheba",
  "cash_on_delivery",
  "crypto",
];

export const PAYMENT_TYPE_META: Record<
  string,
  {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    badge: "primary" | "info" | "warning" | "muted";
  }
> = {
  card_to_card: { label: "کارت به کارت", icon: "card-outline", badge: "primary" },
  sheba: { label: "شبا", icon: "business-outline", badge: "info" },
  cash_on_delivery: {
    label: "پرداخت عند تحویل",
    icon: "cash-outline",
    badge: "warning",
  },
  crypto: { label: "ارز دیجیتال", icon: "logo-bitcoin", badge: "muted" },
};

/** The main identifier of an account for list rows. */
export function paymentAccountIdentifier(account: PaymentAccount): string | null {
  switch (account.type) {
    case "card_to_card":
      return account.cardNumber || null;
    case "sheba":
      return account.sheba || null;
    case "crypto":
      return account.cryptoAddress || null;
    default:
      return null;
  }
}

export function groupDigits(value: string, size = 4): string {
  const digits = value.replace(/\D/g, "");
  return digits.replace(new RegExp(`(.{${size}})`, "g"), "$1 ").trim();
}
