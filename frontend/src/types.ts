export type ProductStatus = "active" | "inactive";

export interface Category {
  id: number;
  name: string;
  slug: string;
  parent_id?: number | null;
}

export interface ProductImage {
  id: number;
  image_url: string;
  sort_order: number;
}

export interface ProductListItem {
  id: number;
  name: string;
  slug: string;
  price_cents: number;
  price: string;
  stock: number;
  status: ProductStatus;
  category: Category;
  thumbnail_url: string | null;
  images: ProductImage[];
}

export interface ProductDetail extends ProductListItem {
  description: string | null;
  images: ProductImage[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export type OrderStatus = "pending" | "completed" | "cancelled";

export interface OrderItem {
  id: number;
  product_id: number;
  quantity: number;
  price_cents: number;
  price: number;
  product_name: string;
  product_slug: string;
  thumbnail_url: string | null;
}

export interface Order {
  id: number;
  token: string;
  customer_name: string;
  customer_phone: string;
  delivery_method: "envio" | "retiro";
  delivery_address: string | null;
  notes: string | null;
  status: OrderStatus;
  subtotal_cents: number;
  subtotal: number;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}
