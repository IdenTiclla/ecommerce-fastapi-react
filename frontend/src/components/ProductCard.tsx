import { Link } from "react-router-dom";

import { resolveMedia } from "../services/api";
import type { ProductListItem } from "../types";
import { formatPrice } from "../utils/format";

interface Props {
  product: ProductListItem;
}

export default function ProductCard({ product }: Props) {
  const img = resolveMedia(product.thumbnail_url);
  return (
    <Link
      to={`/producto/${product.slug}`}
      className="group flex flex-col bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="aspect-square bg-slate-100 flex items-center justify-center overflow-hidden">
        {img ? (
          <img
            src={img}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
          />
        ) : (
          <span aria-hidden className="text-4xl text-slate-300">📦</span>
        )}
      </div>
      <div className="p-3 flex flex-col gap-1">
        <span className="text-xs text-emerald-700">{product.category.name}</span>
        <h3 className="text-sm font-medium line-clamp-2 min-h-[2.5rem]">{product.name}</h3>
        <span className="text-base font-semibold mt-1">{formatPrice(product.price_cents)}</span>
      </div>
    </Link>
  );
}
