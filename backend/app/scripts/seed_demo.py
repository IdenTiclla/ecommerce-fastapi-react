"""Seed a handful of categories and products for local development.

Usage: python -m app.scripts.seed_demo
"""
from __future__ import annotations

from app.core.db import SessionLocal
from app.models import Product, ProductStatus
from app.repositories.category_repo import CategoryRepository
from app.repositories.product_repo import ProductRepository


CATEGORIES = [
    # (name, slug, parent_slug)
    ("Bebidas", "bebidas", None),
    ("Snacks", "snacks", None),
    ("Limpieza", "limpieza", None),
    ("Electrodomésticos", "electrodomesticos", None),
    ("Licuadoras", "licuadoras", "electrodomesticos"),
    ("Microondas", "microondas", "electrodomesticos"),
    ("Snacks Saludables", "snacks-saludables", "snacks"),
]

PRODUCTS = [
    # (name, slug, category_slug, price_cents, stock, description)
    ("Gaseosa 1.5L", "gaseosa-1-5l", "bebidas", 25000, 40, "Botella de 1.5 litros."),
    ("Agua Mineral 500ml", "agua-mineral-500ml", "bebidas", 8000, 120, "Pack individual."),
    ("Papas Fritas 150g", "papas-fritas-150g", "snacks", 18000, 60, "Bolsa familiar."),
    ("Chocolate 80g", "chocolate-80g", "snacks", 12000, 80, "Chocolate con leche."),
    ("Detergente 1L", "detergente-1l", "limpieza", 45000, 25, "Concentrado, multiusos."),
    (
        "Licuadora de Vaso 500W",
        "licuadora-vaso-500w",
        "licuadoras",
        1200000,
        15,
        "Licuadora con jarra de vidrio de 1.5L y cuchillas de acero inoxidable.",
    ),
    (
        "Microondas Digital 20L",
        "microondas-digital-20l",
        "microondas",
        1800000,
        10,
        "Microondas con 6 programas de cocción automática.",
    ),
    (
        "Mix de Frutos Secos 200g",
        "frutos-secos-200g",
        "snacks-saludables",
        35000,
        50,
        "Mezcla de almendras, nueces y pasas sin sal.",
    ),
]

MOCK_IMAGES = {
    "licuadora-vaso-500w": [
        "https://images.unsplash.com/photo-1578643463396-0997cb5328c1?w=600&q=80",
        "https://images.unsplash.com/photo-1570222019484-cfae560a6b4a?w=600&q=80"
    ],
    "microondas-digital-20l": [
        "https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=600&q=80",
        "https://images.unsplash.com/photo-1585238342024-78d387f4a707?w=600&q=80"
    ],
    "frutos-secos-200g": [
        "https://images.unsplash.com/photo-1596547609652-9cf5d8d76921?w=600&q=80",
        "https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=600&q=80"
    ]
}


def main() -> int:
    with SessionLocal() as db:
        cat_repo = CategoryRepository(db)
        prod_repo = ProductRepository(db)

        slug_to_category = {}
        # First pass: Create parent categories
        for name, slug, parent_slug in CATEGORIES:
            if not parent_slug:
                existing = cat_repo.get_by_slug(slug)
                slug_to_category[slug] = existing or cat_repo.create(name=name, slug=slug)

        # Second pass: Create subcategories
        for name, slug, parent_slug in CATEGORIES:
            if parent_slug:
                existing = cat_repo.get_by_slug(slug)
                parent = slug_to_category[parent_slug]
                slug_to_category[slug] = existing or cat_repo.create(
                    name=name, slug=slug, parent_id=parent.id
                )

        created = 0
        for name, slug, cat_slug, price_cents, stock, description in PRODUCTS:
            existing_prod = prod_repo.get_by_slug(slug)
            if existing_prod:
                # If product already exists, make sure it has the mock images if defined
                if slug in MOCK_IMAGES and not existing_prod.images:
                    for i, img_url in enumerate(MOCK_IMAGES[slug]):
                        prod_repo.add_image(existing_prod.id, img_url, sort_order=i)
                continue
            
            product = prod_repo.create(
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
            
            # Add multiple images if defined for this product to showcase the carousel
            if slug in MOCK_IMAGES:
                for i, img_url in enumerate(MOCK_IMAGES[slug]):
                    prod_repo.add_image(product.id, img_url, sort_order=i)
            
            created += 1

        db.commit()
        print(f"Seed complete. Categories: {len(slug_to_category)}, new products: {created}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
