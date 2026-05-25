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
