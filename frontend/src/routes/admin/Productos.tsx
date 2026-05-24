import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import Button from "../../components/ui/Button";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Input from "../../components/ui/Input";
import { useToast } from "../../components/ui/Toast";
import { deleteProduct, listAdminProducts, patchProductStatus } from "../../services/adminApi";
import type { ProductListItem } from "../../types";
import { formatPrice } from "../../utils/format";

export default function Productos() {
  const toast = useToast();
  const [items, setItems] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [deleting, setDeleting] = useState<ProductListItem | null>(null);

  const reload = async (query?: string) => {
    setLoading(true);
    try {
      const data = await listAdminProducts({ q: query, pageSize: 100 });
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
  }, []);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    reload(q.trim() || undefined);
  };

  const toggleStatus = async (p: ProductListItem) => {
    const next = p.status === "active" ? "inactive" : "active";
    try {
      await patchProductStatus(p.id, next);
      toast.success(next === "active" ? "Producto activado." : "Producto desactivado.");
      reload(q.trim() || undefined);
    } catch {
      toast.error("No se pudo cambiar el estado.");
    }
  };

  const onDelete = async () => {
    if (!deleting) return;
    try {
      await deleteProduct(deleting.id);
      toast.success("Producto eliminado.");
      setDeleting(null);
      reload(q.trim() || undefined);
    } catch {
      toast.error("No se pudo eliminar.");
      setDeleting(null);
    }
  };

  const visible = useMemo(() => items, [items]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col md:flex-row md:items-end gap-3">
        <h1 className="text-2xl font-bold">Productos</h1>
        <form onSubmit={onSearch} className="md:ml-auto flex gap-2" role="search">
          <Input
            type="search"
            placeholder="Buscar…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="md:w-64"
          />
          <Button type="submit" variant="secondary">
            Buscar
          </Button>
        </form>
        <Link
          to="/admin/productos/nuevo"
          className="inline-flex items-center justify-center min-h-11 px-4 rounded-lg bg-emerald-600 text-white font-medium"
        >
          Nuevo
        </Link>
      </div>

      {loading && <p>Cargando…</p>}
      {!loading && visible.length === 0 && <p>No hay productos.</p>}

      <ul className="md:hidden flex flex-col gap-2">
        {visible.map((p) => (
          <li key={p.id} className="bg-white rounded-lg p-3 shadow-sm flex flex-col gap-2">
            <div className="flex justify-between items-start gap-2">
              <div>
                <Link
                  to={`/admin/productos/${p.id}`}
                  className="font-medium text-emerald-700 hover:underline"
                >
                  {p.name}
                </Link>
                <p className="text-xs text-slate-500">{p.category.name}</p>
              </div>
              <span className="text-sm font-semibold">{formatPrice(p.price_cents)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
              <span>Stock: {p.stock}</span>
              <span>Estado: {p.status === "active" ? "Activo" : "Inactivo"}</span>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Button variant="secondary" onClick={() => toggleStatus(p)}>
                {p.status === "active" ? "Desactivar" : "Activar"}
              </Button>
              <Link
                to={`/admin/productos/${p.id}`}
                className="inline-flex items-center min-h-11 px-3 rounded-lg bg-slate-200 text-sm"
              >
                Editar
              </Link>
              <Button variant="danger" onClick={() => setDeleting(p)}>
                Eliminar
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden md:block bg-white rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left">
            <tr>
              <th className="p-3">Nombre</th>
              <th className="p-3">Categoría</th>
              <th className="p-3">Precio</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Estado</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="p-3 font-medium">
                  <Link to={`/admin/productos/${p.id}`} className="text-emerald-700 hover:underline">
                    {p.name}
                  </Link>
                </td>
                <td className="p-3">{p.category.name}</td>
                <td className="p-3">{formatPrice(p.price_cents)}</td>
                <td className="p-3">{p.stock}</td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => toggleStatus(p)}
                    className={`min-h-11 px-3 rounded ${p.status === "active" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}
                  >
                    {p.status === "active" ? "Activo" : "Inactivo"}
                  </button>
                </td>
                <td className="p-3 text-right">
                  <div className="inline-flex gap-2">
                    <Link
                      to={`/admin/productos/${p.id}`}
                      className="min-h-11 inline-flex items-center px-3 rounded bg-slate-200"
                    >
                      Editar
                    </Link>
                    <Button variant="danger" onClick={() => setDeleting(p)}>
                      Eliminar
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={!!deleting}
        title={`Eliminar "${deleting?.name}"?`}
        message="Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        destructive
        onConfirm={onDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
