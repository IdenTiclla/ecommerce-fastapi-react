import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import TextArea from "../../components/ui/TextArea";
import { useToast } from "../../components/ui/Toast";
import { listCategories, resolveMedia } from "../../services/api";
import {
  createProduct,
  deleteProductImage,
  getAdminProduct,
  updateProduct,
  uploadProductImage,
} from "../../services/adminApi";
import type { Category, ProductDetail, ProductStatus } from "../../types";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function buildHierarchicalCategories(cats: Category[]): Category[] {
  const result: Category[] = [];
  const map = new Map<number | null, Category[]>();
  
  cats.forEach((c) => {
    const parentId = c.parent_id ?? null;
    if (!map.has(parentId)) {
      map.set(parentId, []);
    }
    map.get(parentId)!.push(c);
  });
  
  const main = map.get(null) ?? [];
  main.sort((a, b) => a.name.localeCompare(b.name));
  
  function traverse(parentId: number, depth: number) {
    const children = map.get(parentId) ?? [];
    children.sort((a, b) => a.name.localeCompare(b.name));
    children.forEach((c) => {
      result.push({
        ...c,
        name: "  ".repeat(depth) + "— " + c.name,
      });
      traverse(c.id, depth + 1);
    });
  }
  
  main.forEach((c) => {
    result.push(c);
    traverse(c.id, 1);
  });
  
  return result;
}

interface FormState {
  name: string;
  slug: string;
  description: string;
  price_pesos: string;
  stock: string;
  status: ProductStatus;
  category_id: string;
}

const empty: FormState = {
  name: "",
  slug: "",
  description: "",
  price_pesos: "",
  stock: "0",
  status: "active",
  category_id: "",
};

export default function ProductoForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = id !== undefined && id !== "nuevo";
  const productId = isEdit ? Number(id) : null;
  const navigate = useNavigate();
  const toast = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [form, setForm] = useState<FormState>(empty);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listCategories()
      .then((cats) => setCategories(buildHierarchicalCategories(cats)))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!isEdit || productId === null) return;
    setLoading(true);
    getAdminProduct(productId)
      .then((full) => {
        setProduct(full);
        setForm({
          name: full.name,
          slug: full.slug,
          description: full.description ?? "",
          price_pesos: (full.price_cents / 100).toFixed(2),
          stock: String(full.stock),
          status: full.status,
          category_id: String(full.category.id),
        });
      })
      .catch(() => toast.error("No se pudo cargar el producto."))
      .finally(() => setLoading(false));
  }, [isEdit, productId, toast]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((s) => ({ ...s, [key]: value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const pesos = Number(form.price_pesos.replace(",", "."));
    if (isNaN(pesos) || pesos < 0) {
      toast.error("Precio inválido.");
      setSaving(false);
      return;
    }
    const payload = {
      name: form.name,
      slug: form.slug || slugify(form.name),
      description: form.description || null,
      price_cents: Math.round(pesos * 100),
      stock: Math.max(0, Number(form.stock) || 0),
      status: form.status,
      category_id: Number(form.category_id),
    };
    try {
      if (isEdit && productId !== null) {
        await updateProduct(productId, payload);
        toast.success("Producto actualizado.");
      } else {
        const created = await createProduct(payload);
        toast.success("Producto creado.");
        navigate(`/admin/productos/${created.id}`, { replace: true });
        return;
      }
    } catch (err) {
      const msg =
        (err as { response?: { data?: { detail?: string } } } | null)?.response?.data?.detail;
      toast.error(typeof msg === "string" ? msg : "No se pudo guardar.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Cargando…</p>;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">{isEdit ? "Editar producto" : "Nuevo producto"}</h1>

      <form
        onSubmit={onSubmit}
        className="bg-white rounded-xl shadow-sm p-4 grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        <Input
          label="Nombre"
          value={form.name}
          onChange={(e) => update("name", e.target.value)}
          required
        />
        <Input
          label="Slug"
          value={form.slug}
          onChange={(e) => update("slug", e.target.value)}
          placeholder={form.name ? slugify(form.name) : "ej. leche-1l"}
        />
        <Input
          label="Precio (ARS)"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          value={form.price_pesos}
          onChange={(e) => update("price_pesos", e.target.value)}
          required
        />
        <Input
          label="Stock"
          type="number"
          inputMode="numeric"
          min="0"
          value={form.stock}
          onChange={(e) => update("stock", e.target.value)}
          required
        />
        <Select
          label="Categoría"
          value={form.category_id}
          onChange={(e) => update("category_id", e.target.value)}
          required
        >
          <option value="">Seleccionar…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          label="Estado"
          value={form.status}
          onChange={(e) => update("status", e.target.value as ProductStatus)}
        >
          <option value="active">Activo</option>
          <option value="inactive">Inactivo</option>
        </Select>
        <div className="md:col-span-2">
          <TextArea
            label="Descripción"
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
          />
        </div>
        <div className="md:col-span-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button variant="secondary" type="button" onClick={() => navigate("/admin/productos")}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? "Guardar cambios" : "Crear producto"}
          </Button>
        </div>
      </form>

      {isEdit && product && (
        <ImagesPanel
          productId={product.id}
          images={product.images}
          onChange={(next) => setProduct({ ...product, images: next })}
        />
      )}
    </div>
  );
}

interface ImagesPanelProps {
  productId: number;
  images: ProductDetail["images"];
  onChange: (next: ProductDetail["images"]) => void;
}

function ImagesPanel({ productId, images, onChange }: ImagesPanelProps) {
  const toast = useToast();
  const [uploading, setUploading] = useState(false);
  const [drag, setDrag] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    const uploaded = [...images];
    for (const file of Array.from(files)) {
      try {
        const img = await uploadProductImage(productId, file, uploaded.length);
        uploaded.push(img);
      } catch (err) {
        const msg =
          (err as { response?: { data?: { detail?: string } } } | null)?.response?.data?.detail;
        toast.error(typeof msg === "string" ? msg : `No se pudo subir ${file.name}`);
      }
    }
    onChange(uploaded);
    setUploading(false);
  };

  const onDelete = async (imageId: number) => {
    try {
      await deleteProductImage(imageId);
      onChange(images.filter((i) => i.id !== imageId));
      toast.success("Imagen eliminada.");
    } catch {
      toast.error("No se pudo eliminar la imagen.");
    }
  };

  return (
    <section className="bg-white rounded-xl shadow-sm p-4 flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Imágenes</h2>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-6 cursor-pointer text-sm text-slate-600 ${
          drag ? "border-emerald-500 bg-emerald-50" : "border-slate-300"
        }`}
      >
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <span>Arrastrá imágenes aquí o tocá para seleccionar</span>
        <span className="text-xs text-slate-500 mt-1">JPG, PNG o WEBP · máx 5MB</span>
        {uploading && <span className="text-xs text-emerald-700 mt-2">Subiendo…</span>}
      </label>

      {images.length > 0 && (
        <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {images.map((img) => (
            <li key={img.id} className="relative aspect-square bg-slate-100 rounded overflow-hidden">
              <img
                src={resolveMedia(img.image_url) ?? ""}
                alt=""
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => onDelete(img.id)}
                aria-label="Eliminar imagen"
                className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm shadow"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
