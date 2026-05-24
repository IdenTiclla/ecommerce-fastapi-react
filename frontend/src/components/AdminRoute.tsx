import { Navigate, useLocation } from "react-router-dom";

import { useAuthStore } from "../store/authStore";

interface Props {
  children: React.ReactNode;
}

export default function AdminRoute({ children }: Props) {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();
  if (!token) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}
