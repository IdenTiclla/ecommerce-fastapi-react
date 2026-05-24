import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import AdminRoute from "./AdminRoute";
import { useAuthStore } from "../store/authStore";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <div>secret area</div>
            </AdminRoute>
          }
        />
        <Route path="/admin/login" element={<div>login page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("AdminRoute", () => {
  beforeEach(() => {
    useAuthStore.getState().clear();
  });

  it("redirects to /admin/login when there is no token", () => {
    renderAt("/admin");
    expect(screen.getByText("login page")).toBeInTheDocument();
  });

  it("renders children when a token is present", () => {
    useAuthStore.getState().setSession("token-abc", "admin");
    renderAt("/admin");
    expect(screen.getByText("secret area")).toBeInTheDocument();
  });
});
