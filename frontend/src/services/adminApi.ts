import { api } from "./api";
import type {
  Category,
  Paginated,
  ProductDetail,
  ProductImage,
  ProductListItem,
  ProductStatus,
  Order,
  OrderStatus,
} from "../types";

export async function listAdminProducts(params: { q?: string; page?: number; pageSize?: number } = {}): Promise<Paginated<ProductListItem>> {
  const { data } = await api.get<Paginated<ProductListItem>>("/admin/products", {
    params: {
      q: params.q || undefined,
      page: params.page,
      page_size: params.pageSize,
    },
  });
  return data;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>("/auth/login", { username, password });
  return data;
}

export interface CategoryPayload {
  name: string;
  slug: string;
  parent_id?: number | null;
}

export async function createCategory(payload: CategoryPayload): Promise<Category> {
  const { data } = await api.post<Category>("/admin/categories", payload);
  return data;
}

export async function updateCategory(id: number, payload: CategoryPayload): Promise<Category> {
  const { data } = await api.put<Category>(`/admin/categories/${id}`, payload);
  return data;
}

export async function deleteCategory(id: number): Promise<void> {
  await api.delete(`/admin/categories/${id}`);
}

export interface ProductPayload {
  name: string;
  slug: string;
  description: string | null;
  price_cents: number;
  stock: number;
  status: ProductStatus;
  category_id: number;
}

export async function getAdminProduct(id: number): Promise<ProductDetail> {
  const { data } = await api.get<ProductDetail>(`/admin/products/${id}`);
  return data;
}

export async function createProduct(payload: ProductPayload): Promise<ProductDetail> {
  const { data } = await api.post<ProductDetail>("/admin/products", payload);
  return data;
}

export async function updateProduct(id: number, payload: ProductPayload): Promise<ProductDetail> {
  const { data } = await api.put<ProductDetail>(`/admin/products/${id}`, payload);
  return data;
}

export async function deleteProduct(id: number): Promise<void> {
  await api.delete(`/admin/products/${id}`);
}

export async function patchProductStatus(
  id: number,
  status: ProductStatus,
): Promise<ProductDetail> {
  const { data } = await api.patch<ProductDetail>(`/admin/products/${id}/status`, { status });
  return data;
}

export async function patchProductStock(id: number, stock: number): Promise<ProductDetail> {
  const { data } = await api.patch<ProductDetail>(`/admin/products/${id}/stock`, { stock });
  return data;
}

export async function uploadProductImage(
  productId: number,
  file: File,
  sortOrder = 0,
): Promise<ProductImage> {
  const form = new FormData();
  form.append("file", file);
  form.append("sort_order", String(sortOrder));
  const { data } = await api.post<ProductImage>(
    `/admin/products/${productId}/images`,
    form,
  );
  return data;
}

export async function deleteProductImage(imageId: number): Promise<void> {
  await api.delete(`/admin/images/${imageId}`);
}

export async function listAdminOrders(params: { status?: OrderStatus | ""; page?: number; pageSize?: number } = {}): Promise<Paginated<Order>> {
  const { data } = await api.get<Paginated<Order>>("/admin/orders", {
    params: {
      status: params.status || undefined,
      page: params.page,
      page_size: params.pageSize,
    },
  });
  return data;
}

export async function updateOrderStatus(orderId: number, status: OrderStatus): Promise<Order> {
  const { data } = await api.patch<Order>(`/admin/orders/${orderId}/status`, { status });
  return data;
}

export async function getAdminOrder(orderId: number): Promise<Order> {
  const { data } = await api.get<Order>(`/admin/orders/${orderId}`);
  return data;
}

