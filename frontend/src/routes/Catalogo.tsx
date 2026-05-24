import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import ProductCard from "../components/ProductCard";
import { listCategories, listProducts } from "../services/api";
import type { Category, Paginated, ProductListItem } from "../types";

const PAGE_SIZE = 12;

export default function Catalogo() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<Paginated<ProductListItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const category = params.get("category") || "";
  const q = params.get("q") || "";
  const page = Number(params.get("page") || 1);

  useEffect(() => {
    listCategories().then(setCategories).catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listProducts({ category: category || undefined, q: q || undefined, page, pageSize: PAGE_SIZE })
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(() => {
        if (!cancelled) setError("No se pudieron cargar los productos.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [category, q, page]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    setParams(next, { replace: true });
  };

  const goPage = (n: number) => {
    const next = new URLSearchParams(params);
    next.set("page", String(n));
    setParams(next);
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <h1 className="text-xl font-semibold">Catálogo</h1>
        <label className="md:ml-auto flex items-center gap-2">
          <span className="text-sm text-slate-700">Categoría:</span>
          <select
            value={category}
            onChange={(e) => updateParam("category", e.target.value)}
            className="rounded border border-slate-300 px-2 py-2 text-sm"
          >
            <option value="">Todas</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {q && (
        <p className="text-sm text-slate-600">
          Resultados para: <strong>{q}</strong>
        </p>
      )}

      {loading && <p>Cargando…</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && data && data.items.length === 0 && (
        <p className="text-slate-600">No se encontraron productos.</p>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {data.items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="flex items-center justify-center gap-2 mt-4" aria-label="Paginación">
              <button
                type="button"
                onClick={() => goPage(Math.max(1, page - 1))}
                disabled={page <= 1}
                className="px-3 h-11 rounded border border-slate-300 disabled:opacity-50"
              >
                Anterior
              </button>
              <span className="text-sm">
                Página {page} de {totalPages}
              </span>
              <button
                type="button"
                onClick={() => goPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className="px-3 h-11 rounded border border-slate-300 disabled:opacity-50"
              >
                Siguiente
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
