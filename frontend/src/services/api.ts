import axios from "axios";

import { useAuthStore } from "../store/authStore";
import type { Category, Paginated, ProductDetail, ProductListItem, Order } from "../types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1";
const MEDIA_URL = import.meta.env.VITE_MEDIA_URL ?? "http://localhost:8000/media";

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15_000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error?.response?.status === 401) {
      const { token, clear } = useAuthStore.getState();
      if (token) {
        clear();
        if (typeof window !== "undefined" && window.location.pathname.startsWith("/admin")) {
          window.location.assign("/admin/login");
        }
      }
    }
    return Promise.reject(error);
  },
);

export function resolveMedia(url: string | null): string | null {
  if (!url) return null;
  if (/^https?:\/\//.test(url)) return url;
  if (url.startsWith("/media/")) {
    const origin = MEDIA_URL.replace(/\/media\/?$/, "");
    return `${origin}${url}`;
  }
  return url;
}

export async function listCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>("/categories");
  return data;
}

export interface ListProductsParams {
  category?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}

export async function listProducts(
  params: ListProductsParams = {},
): Promise<Paginated<ProductListItem>> {
  const { data } = await api.get<Paginated<ProductListItem>>("/products", {
    params: {
      category: params.category || undefined,
      q: params.q || undefined,
      page: params.page,
      page_size: params.pageSize,
    },
  });
  return data;
}

export async function getProduct(slug: string): Promise<ProductDetail> {
  const { data } = await api.get<ProductDetail>(`/products/${slug}`);
  return data;
}

export interface CreateOrderPayload {
  customer_name: string;
  customer_phone: string;
  delivery_method: "envio" | "retiro";
  delivery_address?: string | null;
  notes?: string | null;
  items: {
    product_id: number;
    quantity: number;
  }[];
}

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  const { data } = await api.post<Order>("/orders", payload);
  return data;
}

export async function trackOrder(orderId: number, token: string): Promise<Order> {
  const { data } = await api.get<Order>(`/orders/${orderId}`, {
    params: { token },
  });
  return data;
}
