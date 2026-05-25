import { useEffect, useState } from "react";

import Button from "../../components/ui/Button";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import { useToast } from "../../components/ui/Toast";
import { listCategories } from "../../services/api";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "../../services/adminApi";
import type { Category } from "../../types";

interface Draft {
  name: string;
  slug: string;
  parent_id: string;
}

const empty: Draft = { name: "", slug: "", parent_id: "" };

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default function Categorias() {
  const toast = useToast();
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft>(empty);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(empty);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const reload = async () => {
    setLoading(true);
    try {
      setItems(await listCategories());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
  }, []);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createCategory({
        name: draft.name,
        slug: draft.slug || slugify(draft.name),
        parent_id: draft.parent_id ? Number(draft.parent_id) : null,
      });
      setDraft(empty);
      toast.success("Categoría creada.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err) ?? "No se pudo crear la categoría.");
    }
  };

  const startEdit = (c: Category) => {
    setEditingId(c.id);
    setEditDraft({
      name: c.name,
      slug: c.slug,
      parent_id: c.parent_id ? String(c.parent_id) : "",
    });
  };

  const onUpdate = async (id: number) => {
    try {
      await updateCategory(id, {
        name: editDraft.name,
        slug: editDraft.slug,
        parent_id: editDraft.parent_id ? Number(editDraft.parent_id) : null,
      });
      setEditingId(null);
      toast.success("Categoría actualizada.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err) ?? "No se pudo actualizar.");
    }
  };

  const onDelete = async () => {
    if (!deleting) return;
    try {
      await deleteCategory(deleting.id);
      toast.success("Categoría eliminada.");
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err) ?? "No se pudo eliminar.");
      setDeleting(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Categorías</h1>

      <form
        onSubmit={onCreate}
        className="bg-white rounded-xl shadow-sm p-4 grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end"
      >
        <Input
          label="Nombre"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          required
        />
        <Input
          label="Slug"
          placeholder={draft.name ? slugify(draft.name) : "ej. lacteos"}
          value={draft.slug}
          onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
        />
        <Select
          label="Categoría Padre"
          value={draft.parent_id}
          onChange={(e) => setDraft({ ...draft, parent_id: e.target.value })}
        >
          <option value="">Ninguna (Categoría Principal)</option>
          {items.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Button type="submit">Crear</Button>
      </form>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading && <p className="p-4">Cargando…</p>}
        {!loading && items.length === 0 && <p className="p-4">No hay categorías.</p>}
        <ul className="divide-y divide-slate-100">
          {items.map((c) => {
            const parentName = items.find((p) => p.id === c.parent_id)?.name;
            return (
              <li key={c.id} className="p-3 flex flex-col md:flex-row md:items-center gap-3">
                {editingId === c.id ? (
                  <>
                    <Input
                      value={editDraft.name}
                      onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                      className="md:flex-1"
                    />
                    <Input
                      value={editDraft.slug}
                      onChange={(e) => setEditDraft({ ...editDraft, slug: e.target.value })}
                      className="md:flex-1"
                    />
                    <Select
                      value={editDraft.parent_id}
                      onChange={(e) => setEditDraft({ ...editDraft, parent_id: e.target.value })}
                      className="md:flex-1"
                    >
                      <option value="">Ninguna (Categoría Principal)</option>
                      {items
                        .filter((other) => other.id !== c.id)
                        .map((other) => (
                          <option key={other.id} value={other.id}>
                            {other.name}
                          </option>
                        ))}
                    </Select>
                    <div className="flex gap-2">
                      <Button onClick={() => onUpdate(c.id)}>Guardar</Button>
                      <Button variant="secondary" onClick={() => setEditingId(null)}>
                        Cancelar
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex-1">
                      <p className="font-medium">
                        {c.name}
                        {parentName && (
                          <span className="ml-2 text-xs font-normal text-slate-500 bg-slate-100 rounded-full px-2 py-0.5">
                            Subcategoría de {parentName}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">/{c.slug}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="secondary" onClick={() => startEdit(c)}>
                        Editar
                      </Button>
                      <Button variant="danger" onClick={() => setDeleting(c)}>
                        Eliminar
                      </Button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <ConfirmDialog
        open={!!deleting}
        title={`Eliminar "${deleting?.name}"?`}
        message="Esta acción no se puede deshacer. Si la categoría tiene productos, no podrá eliminarse."
        confirmLabel="Eliminar"
        destructive
        onConfirm={onDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

function errorMessage(err: unknown): string | null {
  const detail = (err as { response?: { data?: { detail?: string } } } | null)?.response?.data
    ?.detail;
  return typeof detail === "string" ? detail : null;
}
