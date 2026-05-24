import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { listCategories } from "../../services/api";
import { listAdminProducts } from "../../services/adminApi";
import type { ProductListItem } from "../../types";

interface Stats {
  productCount: number;
  categoryCount: number;
  lowStock: ProductListItem[];
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [cats, prods] = await Promise.all([
          listCategories(),
          listAdminProducts({ pageSize: 200 }),
        ]);
        if (cancelled) return;
        const low = prods.items.filter((p) => p.stock <= 5);
        setStats({
          productCount: prods.total,
          categoryCount: cats.length,
          lowStock: low,
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Resumen</h1>
      {loading && <p>Cargando…</p>}
      {stats && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card label="Productos" value={stats.productCount} to="/admin/productos" />
            <Card label="Categorías" value={stats.categoryCount} to="/admin/categorias" />
            <Card label="Bajo stock (≤5)" value={stats.lowStock.length} />
          </div>

          {stats.lowStock.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold mb-2">Productos con bajo stock</h2>
              <ul className="bg-white rounded-lg shadow-sm divide-y divide-slate-100">
                {stats.lowStock.map((p) => (
                  <li key={p.id} className="p-3 flex justify-between items-center">
                    <Link
                      to={`/admin/productos/${p.id}`}
                      className="text-emerald-700 hover:underline"
                    >
                      {p.name}
                    </Link>
                    <span className="text-sm text-slate-700">Stock: {p.stock}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Card({ label, value, to }: { label: string; value: number; to?: string }) {
  const inner = (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <span className="text-sm text-slate-600">{label}</span>
      <p className="text-3xl font-bold mt-1">{value}</p>
    </div>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
}
