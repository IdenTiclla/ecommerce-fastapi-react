import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { getProduct, resolveMedia } from "../services/api";
import { useCartStore } from "../store/cartStore";
import type { ProductDetail } from "../types";
import { formatPrice } from "../utils/format";

export default function Producto() {
  const { slug = "" } = useParams();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const addToCart = useCartStore((s) => s.add);
  const lines = useCartStore((s) => s.lines);

  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getProduct(slug)
      .then((p) => {
        if (cancelled) return;
        setProduct(p);
        setActiveImage(0);
        setQty(1);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.response?.status === 404 ? "Producto no encontrado." : "Error al cargar.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const imagesLen = product?.images.length ?? 0;

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      else if (e.key === "ArrowLeft") {
        setActiveImage((i) => (imagesLen === 0 ? 0 : (i - 1 + imagesLen) % imagesLen));
      } else if (e.key === "ArrowRight") {
        setActiveImage((i) => (imagesLen === 0 ? 0 : (i + 1) % imagesLen));
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxOpen, imagesLen]);

  if (loading) return <p>Cargando…</p>;
  if (error)
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-red-600">{error}</p>
        <Link to="/catalogo" className="text-emerald-700 underline">
          Volver al catálogo
        </Link>
      </div>
    );
  if (!product) return null;

  const images = product.images;
  const hasImages = images.length > 0;
  const mainImg = hasImages ? resolveMedia(images[activeImage].image_url) : null;
  const outOfStock = product.stock <= 0;
  const inCart = lines.find((l) => l.id === product.id)?.qty ?? 0;
  const remaining = Math.max(0, product.stock - inCart);
  const maxAddable = Math.max(1, remaining);
  const cannotAddMore = remaining <= 0;

  const showPrev = () =>
    setActiveImage((i) => (images.length === 0 ? 0 : (i - 1 + images.length) % images.length));
  const showNext = () =>
    setActiveImage((i) => (images.length === 0 ? 0 : (i + 1) % images.length));

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (images.length < 2) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      showPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      showNext();
    }
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || images.length < 2) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 40) {
      if (delta < 0) showNext();
      else showPrev();
    }
    touchStartX.current = null;
  };

  const onAdd = () => {
    if (cannotAddMore) return;
    const clamped = Math.min(qty, remaining);
    addToCart(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        price_cents: product.price_cents,
        stock: product.stock,
        thumbnail_url: images[0]?.image_url ?? null,
      },
      clamped,
    );
    setAdded(true);
    setQty(1);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <div
          className="relative aspect-square bg-white rounded-lg overflow-hidden flex items-center justify-center select-none"
          role={images.length > 1 ? "region" : undefined}
          aria-roledescription={images.length > 1 ? "carrusel" : undefined}
          aria-label={images.length > 1 ? `Imágenes de ${product.name}` : undefined}
          tabIndex={images.length > 1 ? 0 : -1}
          onKeyDown={onKeyDown}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {mainImg ? (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Ampliar imagen"
              className="w-full h-full block cursor-zoom-in"
            >
              <img
                src={mainImg}
                alt={`${product.name} — imagen ${activeImage + 1} de ${images.length}`}
                className="w-full h-full object-cover"
                draggable={false}
              />
            </button>
          ) : (
            <span aria-hidden className="text-6xl text-slate-300">📦</span>
          )}

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={showPrev}
                aria-label="Imagen anterior"
                className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/85 hover:bg-white shadow flex items-center justify-center text-xl"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={showNext}
                aria-label="Imagen siguiente"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/85 hover:bg-white shadow flex items-center justify-center text-xl"
              >
                ›
              </button>
              <div
                className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5"
                aria-hidden
              >
                {images.map((img, i) => (
                  <span
                    key={img.id}
                    className={`h-1.5 rounded-full transition-all ${
                      i === activeImage ? "w-4 bg-emerald-600" : "w-1.5 bg-white/80"
                    }`}
                  />
                ))}
              </div>
              <span className="sr-only" aria-live="polite">
                Imagen {activeImage + 1} de {images.length}
              </span>
            </>
          )}
        </div>

        {images.length > 1 && (
          <ul className="flex gap-2 mt-3 overflow-x-auto" aria-label="Miniaturas">
            {images.map((img, i) => (
              <li key={img.id}>
                <button
                  type="button"
                  onClick={() => setActiveImage(i)}
                  aria-label={`Ver imagen ${i + 1}`}
                  aria-current={i === activeImage}
                  className={`w-16 h-16 rounded border ${
                    i === activeImage ? "border-emerald-600" : "border-slate-300"
                  }`}
                >
                  <img
                    src={resolveMedia(img.image_url) ?? ""}
                    alt=""
                    className="w-full h-full object-cover rounded"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <Link
          to={`/catalogo?category=${product.category.slug}`}
          className="text-sm font-semibold text-emerald-700 hover:text-emerald-900 hover:underline w-fit"
        >
          {product.category.name}
        </Link>
        <h1 className="text-2xl font-bold">{product.name}</h1>
        <p className="text-2xl font-semibold">{formatPrice(product.price_cents)}</p>
        {product.description && (
          <p className="text-slate-700 whitespace-pre-line">{product.description}</p>
        )}
        <p className="text-sm text-slate-600">
          {outOfStock ? "Sin stock" : `Stock disponible: ${product.stock}`}
          {!outOfStock && inCart > 0 && (
            <span className="ml-1">
              · Ya tienes {inCart} en el carrito
              {cannotAddMore ? " (límite alcanzado)" : ""}
            </span>
          )}
        </p>

        {!outOfStock && !cannotAddMore && (
          <div className="flex items-center gap-3 mt-2">
            <label htmlFor="qty" className="text-sm">
              Cantidad:
            </label>
            <input
              id="qty"
              type="number"
              inputMode="numeric"
              min={1}
              max={maxAddable}
              value={qty}
              onChange={(e) =>
                setQty(Math.max(1, Math.min(maxAddable, Number(e.target.value) || 1)))
              }
              className="w-20 h-11 rounded border border-slate-300 px-2"
            />
          </div>
        )}

        <button
          type="button"
          onClick={onAdd}
          disabled={outOfStock || cannotAddMore}
          className="mt-3 w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-6 rounded-lg disabled:bg-slate-300"
        >
          {outOfStock
            ? "Sin stock"
            : cannotAddMore
              ? "Stock máximo en carrito"
              : "Agregar al carrito"}
        </button>

        {added && (
          <p role="status" className="text-emerald-700 text-sm">
            Producto agregado al carrito.
          </p>
        )}
      </div>

      {lightboxOpen && mainImg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Imagen de ${product.name}`}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxOpen(false);
            }}
            aria-label="Cerrar"
            className="absolute top-3 right-3 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-2xl flex items-center justify-center shadow"
          >
            ✕
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  showPrev();
                }}
                aria-label="Imagen anterior"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center text-2xl"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  showNext();
                }}
                aria-label="Imagen siguiente"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center text-2xl"
              >
                ›
              </button>
              <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/90 text-sm bg-black/40 rounded-full px-3 py-1">
                {activeImage + 1} / {images.length}
              </span>
            </>
          )}

          <img
            src={mainImg}
            alt={`${product.name} — imagen ${activeImage + 1} de ${images.length}`}
            className="max-w-full max-h-full object-contain cursor-zoom-out"
            onClick={(e) => e.stopPropagation()}
            draggable={false}
          />
        </div>
      )}
    </div>
  );
}
