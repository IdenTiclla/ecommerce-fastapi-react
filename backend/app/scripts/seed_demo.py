"""Seed a handful of categories and products for local development.

Usage: python -m app.scripts.seed_demo
"""
from __future__ import annotations

from app.core.db import SessionLocal
from app.models import Product, ProductStatus
from app.repositories.category_repo import CategoryRepository
from app.repositories.product_repo import ProductRepository


CATEGORIES = [
    ("Bebidas", "bebidas"),
    ("Snacks", "snacks"),
    ("Limpieza", "limpieza"),
]

PRODUCTS = [
    # (name, slug, category_slug, price_cents, stock, description)
    ("Gaseosa 1.5L", "gaseosa-1-5l", "bebidas", 25000, 40, "Botella de 1.5 litros."),
    ("Agua Mineral 500ml", "agua-mineral-500ml", "bebidas", 8000, 120, "Pack individual."),
    ("Papas Fritas 150g", "papas-fritas-150g", "snacks", 18000, 60, "Bolsa familiar."),
    ("Chocolate 80g", "chocolate-80g", "snacks", 12000, 80, "Chocolate con leche."),
    ("Detergente 1L", "detergente-1l", "limpieza", 45000, 25, "Concentrado, multiusos."),
]


def main() -> int:
    with SessionLocal() as db:
        cat_repo = CategoryRepository(db)
        prod_repo = ProductRepository(db)

        slug_to_category = {}
        for name, slug in CATEGORIES:
            existing = cat_repo.get_by_slug(slug)
            slug_to_category[slug] = existing or cat_repo.create(name=name, slug=slug)

        created = 0
        for name, slug, cat_slug, price_cents, stock, description in PRODUCTS:
            if prod_repo.get_by_slug(slug):
                continue
            prod_repo.create(
                Product(
                    name=name,
                    slug=slug,
                    description=description,
                    price_cents=price_cents,
                    stock=stock,
                    status=ProductStatus.active,
                    category_id=slug_to_category[cat_slug].id,
                )
            )
            created += 1

        db.commit()
        print(f"Seed complete. Categories: {len(slug_to_category)}, new products: {created}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
