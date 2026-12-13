import AsyncStorage from "@react-native-async-storage/async-storage";

import { toast } from "../components/Toast";
import type {
  AuditLog,
  AuthResponse,
  Brand,
  Category,
  CategoryAttribute,
  Order,
  Paginated,
  Product,
  ReceiptHistoryItem,
  Store,
  User,
} from "./types";

/**
 * API base URL, read from the environment. `.env.example` declares it empty and
 * each environment fills it in:

EXPO_PUBLIC_API_URL=
 */
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";

const TOKEN_KEY = "rollchi_admin_token";
export const STORE_KEY = "rollchi_admin_store_id";
export const JUST_LOGGED_IN_KEY = "rollchi_admin_just_logged_in";

let unauthorizedHandler: (() => void) | null = null;

/** Called when the API answers 401 so the app can return to the login screen. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

const isFormData = (body: unknown): body is FormData =>
  typeof FormData !== "undefined" && body instanceof FormData;

/** Reports the failure as a toast and returns the error to throw. */
function apiError(message: string, status?: number, silent = false): Error {
  if (!silent) toast.error(message);
  const error = new Error(message);
  const meta = error as { toasted?: boolean; status?: number };
  meta.toasted = !silent;
  if (status != null) meta.status = status;
  return error;
}

function errorMessage(text: string, status: number): string {
  if (text) {
    try {
      const parsed = JSON.parse(text) as { message?: unknown };
      const message = parsed?.message;
      if (Array.isArray(message)) return message.join("؛ ");
      if (typeof message === "string" && message.trim()) return message;
    } catch {
      return text.slice(0, 300);
    }
  }
  return `درخواست ناموفق (HTTP ${status})`;
}

export interface ApiOptions {
  /**
   * Skips the automatic error toast. Used by background polling, which must not
   * spam the user on repeated failures.
   */
  silent?: boolean;
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
  apiOptions: ApiOptions = {},
): Promise<T> {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  const storeId = await AsyncStorage.getItem(STORE_KEY);
  const formData = isFormData(options.body);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        // Let the runtime add the multipart boundary itself.
        ...(formData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(storeId ? { "x-store-id": storeId } : {}),
        ...(options.headers ?? {}),
      },
    });
  } catch {
    throw apiError(
      "اتصال به سرور برقرار نشد؛ اتصال اینترنت را بررسی کنید.",
      undefined,
      apiOptions.silent,
    );
  }

  const text = await response.text();

  if (response.status === 401) {
    unauthorizedHandler?.();
    throw apiError(
      "نشست شما منقضی شده است؛ لطفاً دوباره وارد شوید.",
      401,
      apiOptions.silent,
    );
  }

  if (!response.ok) {
    throw apiError(
      errorMessage(text, response.status),
      response.status,
      apiOptions.silent,
    );
  }

  return (text ? JSON.parse(text) : undefined) as T;
}

export const getToken = () => AsyncStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => AsyncStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => AsyncStorage.removeItem(TOKEN_KEY);

export const resolveImage = (url: string | null | undefined): string | null => {
  if (!url) return null;
  return url.startsWith("http") || url.startsWith("data:") || url.startsWith("blob:")
    ? url
    : `${API_URL}${url}`;
};

type PickedImage = {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  file?: File | null;
};

/**
 * Builds the multipart body for an image picked with expo-image-picker.
 * On web the picker exposes a real File, which is what the browser can send;
 * on native it exposes a uri that React Native streams itself.
 */
/** Loads an authenticated file (e.g. a payment receipt) as a data URL. */
export async function loadAuthedImage(
  url: string | null | undefined,
): Promise<string | null> {
  const src = resolveImage(url);
  if (!src) return null;
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  const response = await fetch(src, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    throw new Error("بارگذاری تصویر ناموفق بود");
  }
  const blob = await response.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("بارگذاری تصویر ناموفق بود"));
    reader.readAsDataURL(blob);
  });
}

export function imageFormData(asset: PickedImage): FormData {
  const form = new FormData();
  if (asset.file) {
    form.append("file", asset.file as any);
  } else {
    form.append("file", {
      uri: asset.uri,
      name: asset.fileName ?? "image.jpg",
      type: asset.mimeType ?? "image/jpeg",
    } as any);
  }
  return form;
}

export const login = (phone: string, password: string) =>
  api<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ phone, password }),
  });

export const getMe = () => api<User>("/auth/me");

export const getStores = () => api<Store[]>("/stores");

export const createStore = (data: {
  name: string;
  code?: string;
  phone?: string;
  address?: string;
  isActive?: boolean;
}) =>
  api<Store>("/stores", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateStore = (
  id: string,
  data: Partial<Pick<Store, "name" | "code" | "phone" | "address" | "isActive">>,
) =>
  api<Store>(`/stores/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const getProducts = (
  page = 1,
  limit = 20,
  options?: { categoryId?: string; isActive?: boolean; search?: string },
) => {
  const params = [`page=${page}`, `limit=${limit}`];
  if (options?.categoryId) params.push(`categoryId=${encodeURIComponent(options.categoryId)}`);
  if (options?.isActive !== undefined) params.push(`isActive=${options.isActive}`);
  else if (!options) params.push("isActive=true");
  if (options?.search?.trim())
    params.push(`search=${encodeURIComponent(options.search.trim())}`);
  return api<Paginated<Product>>(`/products?${params.join("&")}`);
};

export interface Warehouse {
  id: string;
  name: string;
  address?: string | null;
  description?: string | null;
  isActive: boolean;
  productCount: number;
  totalQuantity: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface WarehouseProduct {
  id: string;
  warehouseId: string;
  productId: string;
  quantity: number;
  product: Product;
  createdAt?: string;
  updatedAt?: string;
}

export const getWarehouses = (page = 1, limit = 100, search = "") => {
  const params = [`page=${page}`, `limit=${limit}`];
  if (search.trim()) params.push(`search=${encodeURIComponent(search.trim())}`);
  return api<Paginated<Warehouse>>(`/warehouses?${params.join("&")}`);
};

export const getWarehouse = (id: string) =>
  api<Warehouse>(`/warehouses/${id}`);

export const createWarehouse = (data: {
  name: string;
  address?: string | null;
  description?: string | null;
  isActive?: boolean;
}) =>
  api<Warehouse>(`/warehouses`, {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateWarehouse = (
  id: string,
  data: {
    name?: string;
    address?: string | null;
    description?: string | null;
    isActive?: boolean;
  },
) =>
  api<Warehouse>(`/warehouses/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deleteWarehouse = (id: string) =>
  api<void>(`/warehouses/${id}`, { method: "DELETE" });

export const getWarehouseProducts = (
  id: string,
  page = 1,
  limit = 100,
  search = "",
) => {
  const params = [`page=${page}`, `limit=${limit}`];
  if (search.trim()) params.push(`search=${encodeURIComponent(search.trim())}`);
  return api<Paginated<WarehouseProduct>>(
    `/warehouses/${id}/products?${params.join("&")}`,
  );
};

export const addWarehouseProducts = (
  id: string,
  items: { productId: string; quantity: number }[],
) =>
  api<WarehouseProduct[]>(`/warehouses/${id}/products`, {
    method: "POST",
    body: JSON.stringify({ items }),
  });

export const updateWarehouseProduct = (
  id: string,
  productId: string,
  quantity: number,
) =>
  api<WarehouseProduct>(`/warehouses/${id}/products/${productId}`, {
    method: "PUT",
    body: JSON.stringify({ quantity }),
  });

export const removeWarehouseProduct = (id: string, productId: string) =>
  api<void>(`/warehouses/${id}/products/${productId}`, { method: "DELETE" });

export const getOrders = (page = 1, limit = 20) =>
  api<Paginated<Order>>(`/orders?page=${page}&limit=${limit}`);

export const getUsers = (page = 1, limit = 20, search = "") => {
  const params = [`page=${page}`, `limit=${limit}`];
  if (search.trim()) params.push(`search=${encodeURIComponent(search.trim())}`);
  return api<Paginated<User>>(`/users?${params.join("&")}`);
};

export const updateOrderStatus = (id: string, status: string) =>
  api<Order>(`/orders/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });

// Admin orders
export interface AdminOrdersQuery {
  page?: number;
  limit?: number;
  status?: string;
  paymentStatus?: string;
  search?: string;
}

export const getAdminOrders = (query: AdminOrdersQuery = {}) => {
  const params = [`page=${query.page ?? 1}`, `limit=${query.limit ?? 10}`];
  if (query.status) params.push(`status=${encodeURIComponent(query.status)}`);
  if (query.paymentStatus)
    params.push(`paymentStatus=${encodeURIComponent(query.paymentStatus)}`);
  if (query.search?.trim())
    params.push(`search=${encodeURIComponent(query.search.trim())}`);
  return api<Paginated<Order>>(`/orders/admin?${params.join("&")}`);
};

export interface PosCustomer {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  email?: string | null;
}

export const searchPosCustomers = (search: string) =>
  api<PosCustomer[]>(
    `/orders/admin/pos/customers?search=${encodeURIComponent(search.trim())}`,
  );

export const createPosCustomer = (data: {
  firstName: string;
  lastName?: string;
  phone: string;
}) =>
  api<PosCustomer>(`/orders/admin/pos/customers`, {
    method: "POST",
    body: JSON.stringify(data),
  });

export const createPosSale = (data: {
  items: { productId: string; quantity: number }[];
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  paymentMethod: "cash" | "card";
  discountAmount?: number;
}) =>
  api<Order>(`/orders/admin/pos`, {
    method: "POST",
    body: JSON.stringify(data),
  });

export const getOrder = (id: string) => api<Order>(`/orders/${id}`);

export const getReceiptHistory = (id: string) =>
  api<ReceiptHistoryItem[]>(`/orders/${id}/receipt-history`);

export const updateOrderPaymentStatus = (
  id: string,
  paymentStatus: string,
  rejectionReason?: string,
) =>
  api<Order>(`/orders/${id}/payment`, {
    method: "PUT",
    body: JSON.stringify({
      paymentStatus,
      ...(rejectionReason ? { rejectionReason } : {}),
    }),
  });

export const deleteOrder = (id: string) =>
  api<{ message: string }>(`/orders/${id}`, { method: "DELETE" });

export const deleteProduct = (id: string) =>
  api<void>(`/products/${id}`, { method: "DELETE" });

export const bulkUpdatePrices = (categoryId: string, percentage: number) =>
  api<{ affected: number }>(`/products/bulk-price`, {
    method: "PUT",
    body: JSON.stringify({ categoryId, percentage }),
  });

export const uploadProductImage = (form: FormData) =>
  api<any>(`/products/upload-image`, { method: "POST", body: form });
export const getProductImages = (productId: string) =>
  api<any>(`/products/${productId}/images`);
export const uploadProductImageToGallery = (productId: string, form: FormData) =>
  api<any>(`/products/${productId}/images`, { method: "POST", body: form });
export const updateProductImage = (productId: string, imageId: string, data: any) =>
  api<any>(`/products/${productId}/images/${imageId}`, { method: "PUT", body: JSON.stringify(data) });
export const deleteProductImage = (productId: string, imageId: string) =>
  api<void>(`/products/${productId}/images/${imageId}`, { method: "DELETE" });
export const getProductAttributeValues = (productId: string) =>
  api<any>(`/products/${productId}/attribute-values`);
export const createProductAttributeValue = (productId: string, data: any) =>
  api<any>(`/products/${productId}/attribute-values`, { method: "POST", body: JSON.stringify(data) });
export const updateProductAttributeValue = (productId: string, id: string, data: any) =>
  api<any>(`/products/${productId}/attribute-values/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const deleteProductAttributeValue = (productId: string, id: string) =>
  api<void>(`/products/${productId}/attribute-values/${id}`, { method: "DELETE" });
export const createProduct = (data: any) => api<any>(`/products`, { method: "POST", body: JSON.stringify(data) });
export const updateProduct = (id: string, data: any) => api<any>(`/products/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const getProduct = (id: string) => api<any>(`/products/${id}`);

export const toggleUserActive = (id: string, isActive: boolean) =>
  api<User>(`/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
export const createUser = (data: any) => api<any>(`/users`, { method: "POST", body: JSON.stringify(data) });
export const updateUser = (id: string, data: any) => api<any>(`/users/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const getUser = (id: string) => api<any>(`/users/${id}`);
export const getUserAddresses = (id: string) => api<any[]>(`/users/${id}/addresses`);

// Brands
export const getBrands = (page = 1, limit = 50, search = "") =>
  api<Paginated<Brand>>(
    `/brands?page=${page}&limit=${limit}${search ? `&search=${encodeURIComponent(search)}` : ""}`,
  );
export const getBrand = (id: string) => api<Brand>(`/brands/${id}`);
export const deleteBrand = (id: string) => api<void>(`/brands/${id}`, { method: "DELETE" });
export const createBrand = (data: any) => api<any>(`/brands`, { method: "POST", body: JSON.stringify(data) });
export const updateBrand = (id: string, data: any) => api<any>(`/brands/${id}`, { method: "PUT", body: JSON.stringify(data) });
// Categories
export const getCategories = (page = 1, limit = 50, search = "", isActive?: boolean) => {
  const params = [`page=${page}`, `limit=${limit}`];
  if (search) params.push(`search=${encodeURIComponent(search)}`);
  if (isActive !== undefined) params.push(`isActive=${isActive}`);
  return api<Paginated<Category>>(`/categories?${params.join("&")}`);
};
export const getCategory = (id: string) => api<any>(`/categories/${id}`);
export const getCategoryAttributes = (categoryId: string) => api<any>(`/categories/${categoryId}/attributes`);
export const createCategoryAttribute = (categoryId: string, data: any) => api<any>(`/categories/${categoryId}/attributes`, { method: "POST", body: JSON.stringify(data) });
export const updateCategoryAttribute = (categoryId: string, id: string, data: any) => api<any>(`/categories/${categoryId}/attributes/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const deleteCategoryAttribute = (categoryId: string, id: string) => api<void>(`/categories/${categoryId}/attributes/${id}`, { method: "DELETE" });
export const deleteCategory = (id: string) => api<void>(`/categories/${id}`, { method: "DELETE" });
export const createCategory = (data: any) => api<any>(`/categories`, { method: "POST", body: JSON.stringify(data) });
export const updateCategory = (id: string, data: any) => api<any>(`/categories/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const uploadCategoryImage = (form: FormData) => api<any>(`/categories/upload-image`, { method: "POST", body: form });
// Articles
export interface ArticlesQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: "draft" | "published";
}

export const getArticles = (query: ArticlesQuery = {}) => {
  const params = [`page=${query.page ?? 1}`, `limit=${query.limit ?? 10}`];
  if (query.search?.trim())
    params.push(`search=${encodeURIComponent(query.search.trim())}`);
  if (query.status) params.push(`status=${encodeURIComponent(query.status)}`);
  return api<Paginated<Article>>(`/articles/all?${params.join("&")}`);
};
export const getArticle = (id: string) => api<Article>(`/articles/${id}`);
export const deleteArticle = (id: string) =>
  api<{ message: string }>(`/articles/${id}`, { method: "DELETE" });
export const createArticle = (data: any) =>
  api<Article>(`/articles`, { method: "POST", body: JSON.stringify(data) });
export const updateArticle = (id: string, data: any) =>
  api<Article>(`/articles/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const uploadArticleImage = (form: FormData) =>
  api<{ imageUrl: string }>(`/articles/upload-image`, {
    method: "POST",
    body: form,
  });
// Delivery
export interface DeliveryPayload {
  name?: string;
  price?: number;
  description?: string | null;
  isActive?: boolean;
}

export const getDeliveryMethods = () => api<DeliveryMethod[]>(`/delivery`);
export const getDeliveryMethod = (id: string) =>
  api<DeliveryMethod>(`/delivery/${id}`);
export const deleteDeliveryMethod = (id: string) =>
  api<{ message: string }>(`/delivery/${id}`, { method: "DELETE" });
export const createDeliveryMethod = (data: DeliveryPayload) =>
  api<DeliveryMethod>(`/delivery`, { method: "POST", body: JSON.stringify(data) });
export const updateDeliveryMethod = (id: string, data: DeliveryPayload) =>
  api<DeliveryMethod>(`/delivery/${id}`, { method: "PUT", body: JSON.stringify(data) });
// Discounts
export interface AdminDiscountsQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export const getDiscounts = (query: AdminDiscountsQuery = {}) => {
  const params = [`page=${query.page ?? 1}`, `limit=${query.limit ?? 10}`];
  if (query.search?.trim()) params.push(`search=${encodeURIComponent(query.search.trim())}`);
  if (query.status) params.push(`status=${encodeURIComponent(query.status)}`);
  return api<Paginated<Discount>>(`/discounts?${params.join("&")}`);
};

export const getDiscount = (id: string) => api<Discount>(`/discounts/${id}`);
export const getDiscountStats = () => api<DiscountStats>(`/discounts/stats`);
export const deleteDiscount = (id: string) =>
  api<{ message: string }>(`/discounts/${id}`, { method: "DELETE" });

export interface DiscountPayload {
  code?: string;
  description?: string;
  type?: string;
  value?: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  usageLimitPerUser?: number;
  expiresAt?: string;
  isActive?: boolean;
}

export const createDiscount = (data: DiscountPayload) =>
  api<Discount>(`/discounts`, { method: "POST", body: JSON.stringify(data) });
export const updateDiscount = (id: string, data: DiscountPayload) =>
  api<Discount>(`/discounts/${id}`, { method: "PUT", body: JSON.stringify(data) });
// Payment accounts
export interface PaymentAccountPayload {
  name?: string;
  type?: string;
  bankName?: string | null;
  accountHolder?: string | null;
  cardNumber?: string | null;
  sheba?: string | null;
  cryptoAddress?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}

export const getPaymentAccounts = () =>
  api<PaymentAccount[]>(`/payment-accounts`);
export const getPaymentAccount = async (id: string) => {
  const accounts = await getPaymentAccounts();
  return accounts.find((account) => account.id === id) ?? null;
};
export const deletePaymentAccount = (id: string) =>
  api<{ message: string }>(`/payment-accounts/${id}`, { method: "DELETE" });
export const createPaymentAccount = (data: PaymentAccountPayload) =>
  api<PaymentAccount>(`/payment-accounts`, {
    method: "POST",
    body: JSON.stringify(data),
  });
export const updatePaymentAccount = (
  id: string,
  data: PaymentAccountPayload,
) =>
  api<PaymentAccount>(`/payment-accounts/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
// Notifications
export const getNotifications = () => api<Notification[]>(`/notifications`);
export const getUnreadNotificationCount = async (silent = false) => {
  const result = await api<number | { count?: number }>(
    `/notifications/unread-count`,
    {},
    { silent },
  );
  if (typeof result === "number") return result;
  return Number(result?.count ?? 0);
};
export const markNotificationRead = (id: string) =>
  api<Notification>(`/notifications/${id}/read`, { method: "PUT" });
export const markNotificationsRead = (ids: string[]) =>
  Promise.all(ids.map((id) => markNotificationRead(id)));
export const getRolePermissions = () => api<any>(`/permissions/roles`);
export const getPermissions = () => api<any>(`/permissions`);
export const updateRolePermissions = (role: string, permissionKeys: string[]) =>
  api<any>(`/permissions/roles/${role}`, { method: "PUT", body: JSON.stringify({ permissionKeys }) });
export const createPermission = (data: any) => api<any>(`/permissions`, { method: "POST", body: JSON.stringify(data) });
export const deletePermission = (id: string) => api<void>(`/permissions/${id}`, { method: "DELETE" });
// Audit logs
export interface AuditLogsQuery {
  page?: number;
  limit?: number;
  search?: string;
  action?: string;
  resource?: string;
  userId?: string;
  from?: string;
  to?: string;
}

export const getAuditLogs = (query: AuditLogsQuery = {}) => {
  const params = [`page=${query.page ?? 1}`, `limit=${query.limit ?? 20}`];
  if (query.search?.trim())
    params.push(`search=${encodeURIComponent(query.search.trim())}`);
  if (query.action) params.push(`action=${encodeURIComponent(query.action)}`);
  if (query.resource)
    params.push(`resource=${encodeURIComponent(query.resource)}`);
  if (query.userId) params.push(`userId=${encodeURIComponent(query.userId)}`);
  if (query.from) params.push(`from=${encodeURIComponent(query.from)}`);
  if (query.to) params.push(`to=${encodeURIComponent(query.to)}`);
  return api<Paginated<AuditLog>>(`/audit-logs?${params.join("&")}`);
};
// Featured products
export const getFeaturedProducts = () => api<Paginated<FeaturedProduct>>(`/products/featured/list`);
// Permissions
export const getRoles = () => api<Role[]>(`/permissions/roles`);
// Referral
export const getReferralStats = () => api<any>(`/users/referral/stats`);
export const getReferralTiers = () => api<ReferralTier[]>(`/users/referral/tiers`);
export const createReferralTier = (data: any) => api<any>(`/users/referral/tiers`, { method: "POST", body: JSON.stringify(data) });
export const updateReferralTier = (id: string, data: any) => api<any>(`/users/referral/tiers/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const deleteReferralTier = (id: string) => api<void>(`/users/referral/tiers/${id}`, { method: "DELETE" });
// Dashboard
export const getDashboardStats = (query = "") => api<any>(`/dashboard/stats${query}`);

// import types
import type { Article, DeliveryMethod, Discount, DiscountStats, PaymentAccount, Notification, Permission, Role, ReferralTier, FeaturedProduct } from "./types";