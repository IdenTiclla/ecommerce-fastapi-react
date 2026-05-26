import { Route, Routes } from "react-router-dom";

import AdminRoute from "./components/AdminRoute";
import Layout from "./components/Layout";
import { ToastProvider } from "./components/ui/Toast";
import Carrito from "./routes/Carrito";
import Catalogo from "./routes/Catalogo";
import Home from "./routes/Home";
import Producto from "./routes/Producto";
import MisPedidos from "./routes/MisPedidos";
import SeguimientoPedido from "./routes/SeguimientoPedido";
import AdminLayout from "./routes/admin/AdminLayout";
import Categorias from "./routes/admin/Categorias";
import Dashboard from "./routes/admin/Dashboard";
import AdminLogin from "./routes/admin/Login";
import Pedidos from "./routes/admin/Pedidos";
import PedidoDetalle from "./routes/admin/PedidoDetalle";
import ProductoForm from "./routes/admin/ProductoForm";
import Productos from "./routes/admin/Productos";

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="productos" element={<Productos />} />
          <Route path="productos/nuevo" element={<ProductoForm />} />
          <Route path="productos/:id" element={<ProductoForm />} />
          <Route path="categorias" element={<Categorias />} />
          <Route path="pedidos" element={<Pedidos />} />
          <Route path="pedidos/:id" element={<PedidoDetalle />} />
        </Route>


        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<Catalogo />} />
          <Route path="/producto/:slug" element={<Producto />} />
          <Route path="/carrito" element={<Carrito />} />
          <Route path="/mis-pedidos" element={<MisPedidos />} />
          <Route path="/pedido/:id" element={<SeguimientoPedido />} />
          <Route
            path="*"
            element={
              <div className="text-center py-12">
                <p className="text-lg">Página no encontrada.</p>
              </div>
            }
          />
        </Route>
      </Routes>
    </ToastProvider>
  );
}
