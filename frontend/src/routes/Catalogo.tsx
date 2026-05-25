import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import ProductCard from "../components/ProductCard";
import { listCategories, listProducts } from "../services/api";
import type { Category, Paginated, ProductListItem } from "../types";

const PAGE_SIZE = 12;

interface CategoryNode extends Category {
  children: CategoryNode[];
}

function buildCategoryTree(cats: Category[]): CategoryNode[] {
  const nodes: Map<number, CategoryNode> = new Map(
    cats.map((c) => [c.id, { ...c, children: [] }])
  );
  const roots: CategoryNode[] = [];

  nodes.forEach((node) => {
    if (node.parent_id) {
      const parent = nodes.get(node.parent_id);
      if (parent) {
        parent.children.push(node);
      } else {
        roots.push(node);
      }
    } else {
      roots.push(node);
    }
  });

  // Sort roots and child nodes alphabetically
  const sortTree = (list: CategoryNode[]) => {
    list.sort((a, b) => a.name.localeCompare(b.name));
    list.forEach(item => {
      if (item.children.length > 0) {
        sortTree(item.children);
      }
    });
  };

  sortTree(roots);
  return roots;
}

export default function Catalogo() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<Paginated<ProductListItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedCats, setExpandedCats] = useState<Record<number, boolean>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeCategorySlug = params.get("category") || "";
  const searchQuery = params.get("q") || "";
  const page = Number(params.get("page") || 1);

  // Load categories
  useEffect(() => {
    listCategories().then(setCategories).catch(() => undefined);
  }, []);

  // Expand parent category if a child category is selected
  useEffect(() => {
    if (activeCategorySlug && categories.length > 0) {
      const activeCat = categories.find((c) => c.slug === activeCategorySlug);
      if (activeCat && activeCat.parent_id) {
        setExpandedCats((prev) => ({ ...prev, [activeCat.parent_id!]: true }));
      }
    }
  }, [activeCategorySlug, categories]);

  // Load products based on filters
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listProducts({ 
      category: activeCategorySlug || undefined, 
      q: searchQuery || undefined, 
      page, 
      pageSize: PAGE_SIZE 
    })
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(() => {
        if (!cancelled) setError("No se pudieron cargar los productos.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeCategorySlug, searchQuery, page]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    setParams(next, { replace: true });
    setMobileMenuOpen(false);
  };

  const goPage = (n: number) => {
    const next = new URLSearchParams(params);
    next.set("page", String(n));
    setParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleExpand = (e: React.MouseEvent, catId: number) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedCats((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  const categoryTree = buildCategoryTree(categories);
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;
  const activeCategoryName = categories.find((c) => c.slug === activeCategorySlug)?.name || "Todos los Productos";

  // Recursive Category Node Renderer for the Sidebar
  const renderCategoryNode = (node: CategoryNode, depth = 0) => {
    const hasChildren = node.children.length > 0;
    const isExpanded = !!expandedCats[node.id];
    const isActive = activeCategorySlug === node.slug;

    return (
      <div key={node.id} className="flex flex-col">
        <div 
          className={`flex items-center justify-between rounded-xl group px-3 py-2 transition-all duration-200 ${
            isActive 
              ? "bg-emerald-800 text-white font-medium shadow-md shadow-emerald-800/10" 
              : "text-slate-700 hover:bg-slate-100/80 hover:text-slate-900"
          }`}
          style={{ paddingLeft: `${Math.max(12, depth * 16 + 12)}px` }}
        >
          <button
            type="button"
            onClick={() => updateParam("category", node.slug)}
            className="flex-grow text-left text-sm"
          >
            {node.name}
          </button>
          
          {hasChildren && (
            <button
              type="button"
              onClick={(e) => toggleExpand(e, node.id)}
              aria-label={isExpanded ? "Colapsar" : "Expandir"}
              className={`w-6 h-6 rounded-md flex items-center justify-center transition-all ${
                isActive ? "text-emerald-100 hover:bg-emerald-700/60" : "text-slate-400 hover:bg-slate-200"
              }`}
            >
              <span 
                className={`text-xs font-semibold leading-none transform transition-transform duration-200 ${
                  isExpanded ? "rotate-90" : "rotate-0"
                }`}
              >
                ▶
              </span>
            </button>
          )}
        </div>

        {hasChildren && isExpanded && (
          <div className="flex flex-col gap-0.5 mt-0.5 border-l border-slate-100 ml-4 pl-1">
            {node.children.map(child => renderCategoryNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Search Result Description & Breadcrumb Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold tracking-tight font-syne text-slate-900">
          Catálogo
        </h1>
        <p className="text-sm text-slate-500 font-medium">
          Explora nuestra selección. Coordinamos entrega directa por WhatsApp.
        </p>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
        
        {/* SIDEBAR: Categories Tree (Desktop Only) */}
        <aside className="hidden lg:flex flex-col gap-4 sticky top-24 bg-white/70 backdrop-blur-md border border-slate-100 rounded-2xl p-4 shadow-sm">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-3">
            Categorías
          </h2>
          
          <nav className="flex flex-col gap-1" aria-label="Categorías de productos">
            <button
              type="button"
              onClick={() => updateParam("category", "")}
              className={`text-left text-sm rounded-xl px-3 py-2 transition-all ${
                activeCategorySlug === "" 
                  ? "bg-emerald-800 text-white font-medium shadow-md shadow-emerald-800/10" 
                  : "text-slate-700 hover:bg-slate-100/80 hover:text-slate-900"
              }`}
            >
              Todos los Productos
            </button>
            {categoryTree.map(node => renderCategoryNode(node))}
          </nav>
        </aside>

        {/* MOBILE CATEGORY DRAWER / BUTTON */}
        <div className="lg:hidden flex gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            className="w-full bg-white border border-slate-200/80 px-4 py-3 rounded-xl flex items-center justify-between text-sm font-semibold text-slate-800 shadow-sm active:bg-slate-50"
          >
            <span>Filtrar por Categoría: <strong className="text-emerald-700 font-bold">{activeCategoryName}</strong></span>
            <span className="text-xs">▼</span>
          </button>
        </div>

        {/* Mobile menu overlay */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex justify-end" onClick={() => setMobileMenuOpen(false)}>
            <div 
              className="w-80 h-full bg-white p-6 shadow-2xl overflow-y-auto flex flex-col gap-4 animate-fade-in-up" 
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-800 text-lg font-syne">Categorías</h3>
                <button 
                  type="button" 
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-800 flex items-center justify-center font-bold"
                >
                  ✕
                </button>
              </div>
              <nav className="flex flex-col gap-1.5" aria-label="Categorías móvil">
                <button
                  type="button"
                  onClick={() => updateParam("category", "")}
                  className={`text-left text-sm rounded-xl px-3 py-2.5 transition-all ${
                    activeCategorySlug === "" 
                      ? "bg-emerald-800 text-white font-medium" 
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  Todos los Productos
                </button>
                {categoryTree.map(node => renderCategoryNode(node))}
              </nav>
            </div>
          </div>
        )}

        {/* MAIN CATALOG SECTION */}
        <section aria-label="Resultados" className="flex flex-col gap-6 w-full">
          {/* Active filter display indicator (Breadcrumb shape) */}
          {(activeCategorySlug || searchQuery) && (
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex items-center flex-wrap gap-2 text-xs text-slate-600 shadow-inner">
              <span className="font-semibold text-slate-400">Filtro Activo:</span>
              {activeCategorySlug && (
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5 shadow-sm">
                  <span>Categoría: {activeCategoryName}</span>
                  <button 
                    type="button" 
                    onClick={() => updateParam("category", "")} 
                    className="hover:text-emerald-900 font-bold ml-0.5"
                    aria-label="Quitar filtro de categoría"
                  >
                    ✕
                  </button>
                </span>
              )}
              {searchQuery && (
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5 shadow-sm">
                  <span>Búsqueda: &ldquo;{searchQuery}&rdquo;</span>
                  <button 
                    type="button" 
                    onClick={() => updateParam("q", "")} 
                    className="hover:text-emerald-900 font-bold ml-0.5"
                    aria-label="Quitar filtro de búsqueda"
                  >
                    ✕
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Loading, Error and Results display */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <div className="w-10 h-10 rounded-full border-4 border-slate-200 border-t-emerald-700 animate-spin" />
              <p className="text-slate-500 font-medium text-sm">Cargando catálogo premium…</p>
            </div>
          )}

          {error && (
            <div className="bg-rose-50 border border-rose-100 rounded-2xl p-6 text-center text-rose-700 shadow-sm">
              <p className="font-semibold">{error}</p>
            </div>
          )}

          {!loading && !error && data && data.items.length === 0 && (
            <div className="bg-white border border-slate-100 rounded-2xl p-16 text-center shadow-sm flex flex-col items-center justify-center gap-3">
              <span className="text-6xl" aria-hidden>🔍</span>
              <h3 className="font-bold text-slate-800 text-lg">No encontramos productos</h3>
              <p className="text-slate-500 max-w-sm text-sm">
                Intenta buscar con otros términos o seleccionando otra categoría en el menú lateral.
              </p>
              <button 
                type="button"
                onClick={() => { updateParam("category", ""); updateParam("q", ""); }}
                className="mt-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs tracking-wider uppercase py-2.5 px-4 rounded-xl shadow transition-colors"
              >
                Limpiar Filtros
              </button>
            </div>
          )}

          {!loading && !error && data && data.items.length > 0 && (
            <>
              {/* Staggered Card Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 animate-fade-in-up">
                {data.items.map((p, idx) => (
                  <div 
                    key={p.id} 
                    className="opacity-0 animate-fade-in-up" 
                    style={{ 
                      animationFillMode: "forwards",
                      animationDelay: `${idx * 60}ms` 
                    }}
                  >
                    <ProductCard product={p} />
                  </div>
                ))}
              </div>

              {/* Refined Pagination Navigation */}
              {totalPages > 1 && (
                <nav className="flex items-center justify-center gap-2 mt-8 pt-4 border-t border-slate-100/50" aria-label="Paginación">
                  <button
                    type="button"
                    onClick={() => goPage(Math.max(1, page - 1))}
                    disabled={page <= 1}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 font-semibold text-sm text-slate-700 bg-white hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed disabled:bg-slate-50 transition-colors shadow-sm"
                  >
                    Anterior
                  </button>
                  <span className="text-sm font-semibold text-slate-600 px-4">
                    Página <strong className="text-slate-900 font-bold">{page}</strong> de {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => goPage(Math.min(totalPages, page + 1))}
                    disabled={page >= totalPages}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 font-semibold text-sm text-slate-700 bg-white hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed disabled:bg-slate-50 transition-colors shadow-sm"
                  >
                    Siguiente
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
