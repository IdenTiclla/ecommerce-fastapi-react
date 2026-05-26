import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { listAdminOrders } from "../../services/adminApi";
import type { Order, OrderStatus } from "../../types";
import { formatPrice } from "../../utils/format";

type TabStatus = OrderStatus | "";

export default function Pedidos() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState<TabStatus>("");
  const [loading, setLoading] = useState(true);

  const PAGE_SIZE = 15;

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const data = await listAdminOrders({
        status: activeTab,
        page,
        pageSize: PAGE_SIZE,
      });
      setOrders(data.items);
      setTotal(data.total);
    } catch (err) {
      console.error("Error al cargar pedidos del admin:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [activeTab, page]);

  const handleTabChange = (status: TabStatus) => {
    setActiveTab(status);
    setPage(1);
  };

  const dateStr = (isoString: string) => {
    return new Date(isoString).toLocaleDateString("es-ES", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="flex flex-col gap-6 animate-fade-in-up relative">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold font-syne text-slate-900">Bandeja de Pedidos</h1>
          <p className="text-sm text-slate-500 font-outfit">
            Administra los pedidos de WhatsApp, reservas y stock en tiempo real.
          </p>
        </div>
      </div>

      {/* Pestañas de filtrado */}
      <div className="border-b border-slate-200 flex overflow-x-auto gap-2">
        {([
          { label: "Todos", value: "" },
          { label: "Pendientes 🟡", value: "pending" },
          { label: "Completados 🟢", value: "completed" },
          { label: "Cancelados 🔴", value: "cancelled" },
        ] as { label: string; value: TabStatus }[]).map((tab) => (
          <button
            key={tab.value}
            onClick={() => handleTabChange(tab.value)}
            className={`py-3 px-4 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors font-outfit ${
              activeTab === tab.value
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Listado de Pedidos */}
      {loading && orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 animate-pulse">
          <span className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></span>
          <p className="mt-4 text-slate-600 font-medium font-outfit">Cargando bandeja de pedidos...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-5xl block mb-2">📋</span>
          <h3 className="font-bold text-lg font-syne text-slate-800">No hay pedidos disponibles</h3>
          <p className="text-slate-500 font-outfit text-sm mt-1">
            Ningún pedido coincide con el estado seleccionado en este momento.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-outfit">
              <thead>
                <tr className="bg-slate-50 text-slate-600 uppercase text-xs font-semibold border-b border-slate-200">
                  <th className="px-6 py-4">ID</th>
                  <th className="px-6 py-4">Fecha</th>
                  <th className="px-6 py-4">Cliente</th>
                  <th className="px-6 py-4">Entrega</th>
                  <th className="px-6 py-4">Total</th>
                  <th className="px-6 py-4">Estado</th>
                  <th className="px-6 py-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {orders.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => navigate(`/admin/pedidos/${o.id}`)}
                    className="hover:bg-slate-50 transition-colors cursor-pointer group"
                  >
                    <td className="px-6 py-4 font-bold text-slate-900 group-hover:text-emerald-700">
                      #{o.id}
                    </td>
                    <td className="px-6 py-4 text-slate-500 whitespace-nowrap">
                      {dateStr(o.created_at)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-850 truncate max-w-[150px]">{o.customer_name}</div>
                      <div className="text-xs text-slate-400 font-mono">{o.customer_phone}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-slate-650">
                      {o.delivery_method === "envio" ? "🚚 En domicilio" : "🏪 Retiro"}
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-900">
                      {formatPrice(o.subtotal_cents)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {o.status === "pending" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                          Pendiente
                        </span>
                      )}
                      {o.status === "completed" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          Entregado
                        </span>
                      )}
                      {o.status === "cancelled" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                          Cancelado
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        className="text-emerald-600 hover:text-emerald-850 font-semibold text-xs py-1 px-2 rounded hover:bg-emerald-50"
                      >
                        Ver Detalles ➔
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between font-outfit text-sm">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 bg-white rounded-lg border hover:bg-slate-100 disabled:opacity-50 text-slate-600"
              >
                Anterior
              </button>
              <span className="text-slate-500">
                Página {page} de {totalPages}
              </span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 bg-white rounded-lg border hover:bg-slate-100 disabled:opacity-50 text-slate-600"
              >
                Siguiente
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
