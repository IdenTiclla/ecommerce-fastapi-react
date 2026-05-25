import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { listAdminOrders, updateOrderStatus } from "../../services/adminApi";
import { resolveMedia } from "../../services/api";
import type { Order, OrderStatus } from "../../types";
import { formatPrice } from "../../utils/format";

type TabStatus = OrderStatus | "";

export default function Pedidos() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState<TabStatus>("");
  const [loading, setLoading] = useState(true);
  
  // Detalle del pedido seleccionado (Drawer)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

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
      
      // Si el drawer está abierto, actualizar su contenido con los nuevos datos
      if (selectedOrder) {
        const updated = data.items.find((o) => o.id === selectedOrder.id);
        if (updated) {
          setSelectedOrder(updated);
        }
      }
    } catch (err) {
      console.error("Error al cargar pedidos del admin:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [activeTab, page]);

  useEffect(() => {
    if (selectedOrder) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedOrder]);

  const handleTabChange = (status: TabStatus) => {
    setActiveTab(status);
    setPage(1);
  };

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    setActionLoading(true);
    try {
      const updated = await updateOrderStatus(orderId, status);
      setSelectedOrder(updated);
      await fetchOrders();
    } catch (err: any) {
      console.error("Error al cambiar estado:", err);
      alert(err?.response?.data?.detail || "No se pudo actualizar el estado del pedido.");
    } finally {
      setActionLoading(false);
    }
  };

  const openWhatsappChat = (order: Order) => {
    const cleanPhone = order.customer_phone.replace(/\D/g, "");
    const text = encodeURIComponent(
      `Hola ${order.customer_name}, te escribimos de PBM Tienda con respecto a tu pedido *#${order.id}* registrado por WhatsApp.`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${text}`, "_blank", "noopener");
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
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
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
                    onClick={() => setSelectedOrder(o)}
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
                    <td className="px-6 py-4 whitespace-nowrap text-slate-600">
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

      {/* Modal Detalle del Pedido (Ultra-Premium, Perfect Sizing, React Portal & Clean Layout) */}
      {selectedOrder && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
          {/* Fondo oscuro translúcido con desenfoque extremo */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-md transition-opacity duration-300 cursor-pointer z-0"
            onClick={() => setSelectedOrder(null)}
          ></div>

          {/* Contenedor del Modal (Perfectamente Centrado, Altamente Responsivo, Full-screen en móviles, Altura controlada en PC/Tablet) */}
          <div className="relative bg-white w-full h-full sm:h-[85vh] sm:max-h-[85vh] sm:max-w-4xl sm:rounded-3xl border border-slate-200/80 shadow-2xl flex flex-col overflow-hidden animate-fade-in-up z-10">
            
            {/* Cabecera del Modal (Flex Layout con botón de cerrar alineado) */}
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-xl font-bold font-syne text-slate-900">
                  Pedido #{selectedOrder.id}
                </h2>
                {selectedOrder.status === "pending" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                    Pendiente 🟡
                  </span>
                )}
                {selectedOrder.status === "completed" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Entregado 🟢
                  </span>
                )}
                {selectedOrder.status === "cancelled" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-850 border border-rose-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                    Cancelado 🔴
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-all border border-slate-200 shadow-sm active:scale-90"
                aria-label="Cerrar modal"
              >
                <span className="text-lg font-bold">✕</span>
              </button>
            </div>

            {/* Cuerpo del Modal (Scrolleable & Doble Panel responsivo) */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
              {/* Panel Izquierdo: Información del Cliente y Envío */}
              <div className="flex flex-col gap-6">
                <div className="bg-slate-50/80 rounded-2xl p-5 border border-slate-200/50 flex flex-col gap-4">
                  <div className="flex justify-between items-center border-b border-slate-200/60 pb-3">
                    <span className="font-syne font-bold text-slate-800 text-sm">Datos del Cliente</span>
                    <button
                      onClick={() => openWhatsappChat(selectedOrder)}
                      className="text-emerald-700 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold py-1.5 px-3 rounded-xl border border-emerald-200/60 flex items-center gap-1.5 transition-all active:scale-95"
                    >
                      <span>💬 Chat WhatsApp</span>
                    </button>
                  </div>
                  <div className="text-sm grid grid-cols-1 sm:grid-cols-2 gap-4 font-outfit">
                    <div>
                      <span className="text-xs text-slate-400 block mb-0.5">Nombre Completo</span>
                      <span className="font-semibold text-slate-800 text-base">{selectedOrder.customer_name}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block mb-0.5">Teléfono</span>
                      <span className="font-semibold text-slate-800 text-base block">{selectedOrder.customer_phone}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block mb-0.5">Método de Entrega</span>
                      <span className="font-semibold text-slate-800 text-base flex items-center gap-1">
                        {selectedOrder.delivery_method === "envio" ? "🚚 Envío a domicilio" : "🏪 Retiro en tienda"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block mb-0.5">Fecha del Pedido</span>
                      <span className="font-semibold text-slate-800 text-base">{dateStr(selectedOrder.created_at)}</span>
                    </div>
                    {selectedOrder.delivery_method === "envio" && selectedOrder.delivery_address && (
                      <div className="col-span-1 sm:col-span-2">
                        <span className="text-xs text-slate-400 block mb-0.5">Dirección de Envío</span>
                        <p className="font-medium text-slate-700 text-sm leading-relaxed bg-white rounded-xl p-3 border border-slate-200/40">{selectedOrder.delivery_address}</p>
                      </div>
                    )}
                    {selectedOrder.notes && (
                      <div className="col-span-1 sm:col-span-2">
                        <span className="text-xs text-slate-400 block mb-0.5">Referencias / Notas del Cliente</span>
                        <p className="text-slate-600 italic text-sm leading-relaxed bg-white rounded-xl p-3 border border-slate-200/40">"{selectedOrder.notes}"</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Token único y detalles técnicos en caja secundaria */}
                <div className="bg-slate-50/40 rounded-xl p-3 border border-slate-200/20 text-xs text-slate-400 font-mono flex justify-between items-center select-all">
                  <span>UUID: {selectedOrder.token}</span>
                  <span className="text-[10px] bg-slate-200/50 text-slate-600 px-1.5 py-0.5 rounded font-outfit uppercase">Copiar</span>
                </div>
              </div>

              {/* Panel Derecho: Detalle de Productos & Total de Compra */}
              <div className="flex flex-col gap-6 border-t md:border-t-0 md:border-l border-slate-100 md:pl-8 pt-6 md:pt-0">
                <h3 className="font-syne font-bold text-slate-800 text-sm border-b pb-3">Resumen del Pedido</h3>
                
                {/* Altura de lista de productos dinámica: scrollable en desktop para fijar totalizador, expandible en mobile para scroll unificado */}
                <ul className="flex-1 flex flex-col gap-3.5 pr-1 md:overflow-y-auto md:max-h-[280px] lg:max-h-[350px] overflow-visible max-h-none">
                  {selectedOrder.items.map((item) => {
                    const img = resolveMedia(item.thumbnail_url);
                    return (
                      <li key={item.id} className="flex items-center gap-3.5 bg-slate-50/50 rounded-xl p-2.5 border border-slate-100">
                        <div className="w-12 h-12 bg-white rounded-lg flex-shrink-0 overflow-hidden flex items-center justify-center border border-slate-100">
                          {img ? (
                            <img src={img} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span aria-hidden className="text-lg">📦</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="font-semibold text-slate-800 block truncate text-sm font-outfit">
                            {item.product_name}
                          </span>
                          <span className="text-xs text-slate-500 font-outfit">
                            {item.quantity} x {formatPrice(item.price_cents)}
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-bold text-slate-800 text-sm font-outfit">
                            {formatPrice(item.price_cents * item.quantity)}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Resumen Monetario */}
                <div className="border-t border-slate-100 pt-4 bg-slate-50/30 rounded-2xl p-4 border border-slate-200/30">
                  <div className="flex justify-between items-center text-sm text-slate-500 font-outfit mb-2">
                    <span>Subtotal</span>
                    <span>{formatPrice(selectedOrder.subtotal_cents)}</span>
                  </div>
                  <div className="flex justify-between items-center text-base font-bold text-slate-900 font-syne border-t pt-2 border-dashed border-slate-200">
                    <span>Total del Pedido</span>
                    <span className="text-emerald-700 text-lg">{formatPrice(selectedOrder.subtotal_cents)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Acciones del Modal (Sticky Bottom) */}
            <div className="px-6 py-4 sm:py-5 border-t border-slate-100 bg-slate-50/80 backdrop-blur-md flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-4 shrink-0">
              <span className="text-xs text-slate-500 font-outfit hidden sm:block">
                Acciones de actualización de pedido y reserva del stock.
              </span>

              <div className="flex gap-2 w-full sm:w-auto font-outfit">
                {selectedOrder.status === "pending" && (
                  <>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleStatusChange(selectedOrder.id, "completed")}
                      className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold py-2.5 px-5 rounded-xl text-sm transition-all shadow-md disabled:opacity-50"
                    >
                      {actionLoading ? "Procesando..." : "Marcar Entregado"}
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleStatusChange(selectedOrder.id, "cancelled")}
                      className="flex-1 sm:flex-initial bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-800 font-bold py-2.5 px-5 rounded-xl text-sm transition-all border border-rose-200 disabled:opacity-50"
                    >
                      Cancelar Pedido
                    </button>
                  </>
                )}

                {selectedOrder.status === "completed" && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleStatusChange(selectedOrder.id, "cancelled")}
                    className="w-full sm:w-auto bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-800 font-bold py-2.5 px-5 rounded-xl text-sm transition-all border border-rose-200 disabled:opacity-50"
                  >
                    Cancelar Pedido (Reintegrar Stock)
                  </button>
                )}

                {selectedOrder.status === "cancelled" && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleStatusChange(selectedOrder.id, "pending")}
                    className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold py-2.5 px-5 rounded-xl text-sm transition-all shadow-md disabled:opacity-50"
                  >
                    Reactivar Pedido (Descontar Stock)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
