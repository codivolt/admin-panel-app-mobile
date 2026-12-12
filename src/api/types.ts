export interface Store {
  id: string;
  name: string;
  code?: string | null;
  phone?: string | null;
  address?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  stock: number;
  sku?: string | null;
  imageUrl?: string | null;
  isActive?: boolean;
  category?: { id: string; name: string; slug: string } | null;
  brand?: { id: string; name: string; slug: string } | null;
  createdAt?: string;
}

export interface Category {
  id: string;
  parentId?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  isActive?: boolean;
  children?: Category[];
}

export type CategoryAttributeType = "text" | "number" | "select" | "boolean";

export interface CategoryAttribute {
  id: string;
  categoryId: string;
  name: string;
  type: CategoryAttributeType;
  options?: string | null;
  isRequired?: boolean;
  sortOrder?: number;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logo?: string | null;
  imageUrl?: string | null;
  isActive?: boolean;
  createdAt?: string;
}

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "failed";

export type PaymentStatus = "unpaid" | "paid" | "refunded";

export type OrderChannel = "online" | "pos";

export interface OrderItem {
  id?: string;
  productId?: string | null;
  productNameSnapshot?: string;
  productName?: string;
  quantity: number;
  unitPrice: number;
  totalPrice?: number;
}

export interface OrderUser {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  email?: string | null;
}

export type ReceiptStatus = "pending" | "approved" | "rejected";

export interface ReceiptHistoryItem {
  id: string;
  receiptImageUrl?: string | null;
  status: ReceiptStatus;
  rejectionReason?: string | null;
  reviewedAt?: string | null;
  createdAt?: string;
}

export interface Order {
  id: string;
  orderCode?: string | null;
  orderNumber?: string;
  userId?: string | null;
  user?: OrderUser | null;
  customerName?: string | null;
  customerPhone?: string | null;
  customerAddress?: string | null;
  addressId?: string | null;
  deliveryMethodId?: string | null;
  deliveryPrice?: number;
  paymentMethod?: string | null;
  receiptImageUrl?: string | null;
  rejectionReason?: string | null;
  receiptDeadline?: string | null;
  receiptHistory?: ReceiptHistoryItem[];
  courierId?: string | null;
  channel?: OrderChannel;
  storeId?: string | null;
  store?: Store | null;
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  totalAmount?: number;
  total?: number;
  createdAt: string;
  updatedAt?: string;
  items: OrderItem[];
}

export interface User {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  email?: string | null;
  role?: string;
  storeId?: string | null;
  store?: Store | null;
  isActive?: boolean;
  referralCode?: string | null;
  createdAt?: string;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AuthResponse {
  access_token: string;
  user?: User;
}

export interface DashboardStats {
  totalProducts: number;
  totalOrders: number;
  totalUsers: number;
  totalRevenue: number;
}

export interface Article { id: string; title: string; slug: string; excerpt?: string | null; createdAt?: string; }
export interface DeliveryMethod {
  id: string;
  name: string;
  price: number;
  description?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}
export type DiscountType = "percent" | "fixed";
export type DiscountStatus = "active" | "inactive" | "expired" | "used_up";

export interface Discount {
  id: string;
  code: string;
  description?: string | null;
  type: DiscountType;
  value: number;
  minOrderAmount?: number | null;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  usageLimitPerUser?: number;
  usedCount: number;
  expiresAt?: string | null;
  status: DiscountStatus;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface DiscountStats {
  total: number;
  active: number;
  inactive: number;
  expired: number;
  usedUp: number;
}
export type PaymentAccountType =
  | "card_to_card"
  | "sheba"
  | "cash_on_delivery"
  | "crypto";

export interface PaymentAccount {
  id: string;
  name: string;
  type: PaymentAccountType;
  bankName?: string | null;
  accountHolder?: string | null;
  cardNumber?: string | null;
  sheba?: string | null;
  cryptoAddress?: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}
export interface Notification {
  id: string;
  type: string;
  message: string;
  orderId?: string | null;
  read: boolean;
  createdAt: string;
}
export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  content: string;
  coverImage?: string | null;
  authorName?: string | null;
  status: "draft" | "published";
  publishedAt?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  viewCount?: number;
  createdAt?: string;
  updatedAt?: string;
}
export interface Permission { id: string; name: string; description?: string; }
export interface Role { id?: string; name: string; permissions?: string[]; }
export interface AuditLog {
  id: string;
  userId?: string | null;
  userName?: string | null;
  userPhone?: string | null;
  userRole?: string | null;
  method?: string | null;
  path?: string | null;
  action?: string | null;
  resource?: string | null;
  resourceId?: string | null;
  details?: unknown;
  statusCode?: number | null;
  errorMessage?: string | null;
  ip?: string | null;
  createdAt?: string;
}
export interface ReferralTier { id: string; name: string; minPoints?: number; reward?: number; isActive?: boolean; }
export interface FeaturedProduct { id: string; product?: { name: string } | null; productId?: string; }

export interface Address {
  id: string;
  title?: string | null;
  fullName?: string | null;
  recipientName?: string | null;
  phone?: string | null;
  province?: string | null;
  city?: string | null;
  postalCode?: string | null;
  address?: string | null;
  addressLine?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isDefault?: boolean;
}