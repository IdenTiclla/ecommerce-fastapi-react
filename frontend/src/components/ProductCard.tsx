import { useState, useRef } from "react";
import { Link } from "react-router-dom";

import { resolveMedia } from "../services/api";
import { useCartStore } from "../store/cartStore";
import type { ProductListItem } from "../types";
import { formatPrice } from "../utils/format";

interface Props {
  product: ProductListItem;
}

export default function ProductCard({ product }: Props) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const addToCart = useCartStore((s) => s.add);
  const lines = useCartStore((s) => s.lines);
  const inCartQty = lines.find((l) => l.id === product.id)?.qty ?? 0;
  const remaining = Math.max(0, product.stock - inCartQty);
  const isOutOfStock = product.stock <= 0 || remaining <= 0;

  // Gather all valid image URLs
  const imageUrls = product.images?.length > 0 
    ? product.images.map(img => resolveMedia(img.image_url)) 
    : product.thumbnail_url 
      ? [resolveMedia(product.thumbnail_url)] 
      : [];

  const hasImages = imageUrls.length > 0;

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (imageUrls.length < 2) return;
    setActiveIdx((prev) => (prev - 1 + imageUrls.length) % imageUrls.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (imageUrls.length < 2) return;
    setActiveIdx((prev) => (prev + 1) % imageUrls.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || imageUrls.length < 2) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 30) {
      if (delta < 0) {
        setActiveIdx((prev) => (prev + 1) % imageUrls.length);
      } else {
        setActiveIdx((prev) => (prev - 1 + imageUrls.length) % imageUrls.length);
      }
    }
    touchStartX.current = null;
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock || adding) return;

    setAdding(true);
    // Simulate slight luxury micro-delay
    setTimeout(() => {
      addToCart({
        id: product.id,
        slug: product.slug,
        name: product.name,
        price_cents: product.price_cents,
        stock: product.stock,
        thumbnail_url: product.images?.[0]?.image_url ?? product.thumbnail_url,
      }, 1);
      setAdding(false);
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    }, 400);
  };

  return (
    <Link
      to={`/producto/${product.slug}`}
      className="group relative flex flex-col bg-white rounded-2xl border border-slate-100/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_10px_30px_-6px_rgba(0,0,0,0.12)] hover:-translate-y-1.5 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden"
    >
      {/* Product Image Area */}
      <div 
        className="relative aspect-[4/5] bg-slate-50 flex items-center justify-center overflow-hidden select-none"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {hasImages ? (
          <div className="w-full h-full relative">
            {imageUrls.map((url, idx) => (
              <img
                key={url}
                src={url ?? ""}
                alt={`${product.name} — ${idx + 1}`}
                loading="lazy"
                className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ease-in-out ${
                  idx === activeIdx 
                    ? "opacity-100 scale-100" 
                    : "opacity-0 scale-95 pointer-events-none"
                }`}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-slate-300">
            <span aria-hidden className="text-5xl">📦</span>
            <span className="text-xs text-slate-400 font-medium">Sin imagen</span>
          </div>
        )}

        {/* Carousel Navigation Arrows */}
        {imageUrls.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Imagen anterior"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center text-sm shadow-sm md:opacity-0 group-hover:opacity-100 transition-all duration-200 backdrop-blur-sm z-10 border border-slate-100"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Imagen siguiente"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center text-sm shadow-sm md:opacity-0 group-hover:opacity-100 transition-all duration-200 backdrop-blur-sm z-10 border border-slate-100"
            >
              ›
            </button>
          </>
        )}

        {/* Carousel Indicator Dots */}
        {imageUrls.length > 1 && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10">
            {imageUrls.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === activeIdx ? "w-3 bg-emerald-600" : "w-1.5 bg-white/70 shadow-sm"
                }`}
              />
            ))}
          </div>
        )}

        {/* Stock Status Badge */}
        {isOutOfStock && (
          <span className="absolute top-3 left-3 bg-rose-600/90 backdrop-blur-md text-white text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-md shadow-sm z-10">
            Agotado
          </span>
        )}

        {/* Floating Quick Add to Cart Button */}
        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={isOutOfStock || adding}
          className={`absolute bottom-3 right-3 left-3 md:translate-y-8 md:opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] z-10 py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 font-semibold text-xs tracking-wide uppercase shadow-lg select-none ${
            isOutOfStock
              ? "bg-slate-200/90 backdrop-blur-sm text-slate-400 cursor-not-allowed md:hidden"
              : added
                ? "bg-emerald-600 text-white shadow-emerald-500/20"
                : "bg-white/90 backdrop-blur-md text-slate-800 border border-white/40 hover:bg-emerald-700 hover:text-white shadow-slate-900/5 hover:border-emerald-700"
          }`}
        >
          {adding ? (
            <span className="inline-block w-4 h-4 rounded-full border-2 border-slate-400 border-t-slate-800 animate-spin" />
          ) : added ? (
            <>
              <span className="text-sm font-bold">✓</span>
              <span>¡Agregado!</span>
            </>
          ) : isOutOfStock ? (
            <span>Sin Stock</span>
          ) : (
            <>
              <span className="text-sm">🛒</span>
              <span>Comprar</span>
            </>
          )}
        </button>
      </div>

      {/* Info Area */}
      <div className="p-4 flex flex-col gap-1.5 flex-grow">
        {/* Category Tag */}
        <span className="text-[10px] font-bold tracking-wider uppercase text-emerald-800 bg-emerald-50/80 w-fit px-2.5 py-0.5 rounded-full">
          {product.category.name}
        </span>

        {/* Title */}
        <h3 className="text-sm font-medium text-slate-800 line-clamp-2 min-h-[2.5rem] group-hover:text-emerald-700 transition-colors mt-0.5">
          {product.name}
        </h3>

        {/* Price and Stock Remaining */}
        <div className="flex items-baseline justify-between mt-2 pt-2 border-t border-slate-100/50">
          <span className="text-lg font-bold text-slate-900 font-outfit">
            {formatPrice(product.price_cents)}
          </span>
          {product.stock > 0 && remaining <= 3 && remaining > 0 && (
            <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
              Solo {remaining} u.
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
