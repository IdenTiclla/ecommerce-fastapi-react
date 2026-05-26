import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { trackOrder } from "../services/api";
import type { Order } from "../types";
import { formatPrice } from "../utils/format";

interface LocalOrder {
  id: number;
  token: string;
  created_at: string;
  subtotal_cents: number;
}

export default function MisPedidos() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [localOrdersCount, setLocalOrdersCount] = useState(0);

  useEffect(() => {
    const fetchLiveOrders = async () => {
      const storedStr = localStorage.getItem("pbm-guest-orders");
      if (!storedStr) {
        setLoading(false);
        return;
      }

      try {
        const localList: LocalOrder[] = JSON.parse(storedStr);
        setLocalOrdersCount(localList.length);

        if (localList.length === 0) {
          setLoading(false);
          return;
        }

        // Realizar peticiones en paralelo de forma segura
        const promises = localList.map(async (o) => {
          try {
            return await trackOrder(o.id, o.token);
          } catch (err) {
            console.error(`Error al rastrear pedido #${o.id}:`, err);
            return null;
          }
        });

        const results = await Promise.all(promises);
        // Filtrar los pedidos que cargaron correctamente
        const validOrders = results.filter((o): o is Order => o !== null);
        
        // Ordenar por fecha descendente
        validOrders.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        setOrders(validOrders);
      } catch (e) {
        console.error("Error al procesar pedidos de LocalStorage:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchLiveOrders();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-pulse">
        <span className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></span>
        <p className="mt-4 text-slate-600 font-medium font-outfit">Cargando tus pedidos en tiempo real...</p>
      </div>
    );
  }

  if (localOrdersCount === 0 || orders.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 animate-fade-in-up">
        <div className="text-6xl mb-4">📦</div>
        <h1 className="text-2xl font-bold font-syne text-slate-900 mb-2">Sin pedidos registrados</h1>
        <p className="text-slate-600 font-outfit mb-6">
          Aún no has realizado pedidos en este dispositivo o tu historial está vacío.
        </p>
        <Link
          to="/catalogo"
          className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-3 rounded-xl shadow-md transition-all font-outfit"
        >
          Explorar Catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-4 animate-fade-in-up">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold font-syne text-slate-900">Mis Pedidos</h1>
          <p className="text-sm text-slate-600 font-outfit">
            Historial de compras registradas en este navegador.
          </p>
        </div>
        <span className="bg-emerald-50 text-emerald-800 text-xs font-semibold px-2.5 py-1.5 rounded-full border border-emerald-200 font-outfit">
          {orders.length} {orders.length === 1 ? "pedido" : "pedidos"}
        </span>
      </div>

      <div className="flex flex-col gap-4">
        {orders.map((order) => {
          const date = new Date(order.created_at).toLocaleDateString("es-ES", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          });

          // Estado del pedido estilizado
          let statusBadge = (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
              Pendiente 🟡
            </span>
          );
          if (order.status === "completed") {
            statusBadge = (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                Entregado 🟢
              </span>
            );
          } else if (order.status === "cancelled") {
            statusBadge = (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                Cancelado 🔴
              </span>
            );
          }

          return (
            <div
              key={order.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
            >
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5 mb-2">
                  <span className="font-bold font-syne text-lg text-slate-800">
                    Pedido #{order.id}
                  </span>
                  {statusBadge}
                </div>
                <div className="text-sm text-slate-500 font-outfit flex flex-col gap-0.5">
                  <span>Fecha: {date}</span>
                  <span className="truncate">
                    Artículos: {order.items.map((i) => `${i.product_name} (x${i.quantity})`).join(", ")}
                  </span>
                  <span>
                    Método: {order.delivery_method === "envio" ? "🚚 Envío a domicilio" : "🏪 Retiro en tienda"}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row md:flex-col items-stretch md:items-end gap-2 w-full md:w-auto shrink-0 border-t md:border-t-0 pt-3 md:pt-0">
                <div className="text-right mb-1">
                  <span className="text-xs text-slate-500 block font-outfit">Total de compra</span>
                  <span className="font-bold font-outfit text-emerald-700 text-lg">
                    {formatPrice(order.subtotal_cents)}
                  </span>
                </div>
                <Link
                  to={`/pedido/${order.id}?token=${order.token}`}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-medium px-4 py-2.5 rounded-xl text-center text-sm font-outfit transition-colors shadow-sm"
                >
                  Rastrear pedido ➔
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
