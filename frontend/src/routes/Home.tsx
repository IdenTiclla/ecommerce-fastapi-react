import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import ProductCard from "../components/ProductCard";
import { listCategories, listProducts } from "../services/api";
import type { Category, ProductListItem } from "../types";

export default function Home() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [cats, prods] = await Promise.all([
          listCategories(),
          listProducts({ pageSize: 8 }),
        ]);
        if (cancelled) return;
        setCategories(cats);
        setFeatured(prods.items);
      } catch {
        if (!cancelled) setError("No se pudieron cargar los productos.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-8">
      <section
        aria-label="Bienvenida"
        className="rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white px-5 py-8 sm:py-12"
      >
        <h1 className="text-2xl sm:text-4xl font-bold">Bienvenido a PBM</h1>
        <p className="mt-2 sm:mt-3 max-w-xl text-emerald-50">
          Pedí lo que necesites y coordiná la entrega por WhatsApp.
        </p>
        <Link
          to="/catalogo"
          className="inline-block mt-4 bg-white text-emerald-700 font-semibold px-5 py-3 rounded-full"
        >
          Ver catálogo
        </Link>
      </section>

      {categories.filter((c) => !c.parent_id).length > 0 && (
        <section aria-label="Categorías">
          <h2 className="text-lg font-semibold mb-3">Categorías</h2>
          <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {categories
              .filter((c) => !c.parent_id)
              .map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/catalogo?category=${c.slug}`}
                    className="block bg-white rounded-lg p-4 text-center shadow-sm hover:shadow-md"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      )}

      <section aria-label="Productos destacados">
        <h2 className="text-lg font-semibold mb-3">Destacados</h2>
        {loading && <p className="text-slate-600">Cargando…</p>}
        {error && <p className="text-red-600">{error}</p>}
        {!loading && !error && featured.length === 0 && (
          <p className="text-slate-600">No hay productos disponibles.</p>
        )}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
