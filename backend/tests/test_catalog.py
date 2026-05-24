from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import Category, Product, ProductStatus


def _seed_more(db: Session, category: Category) -> None:
    db.add_all(
        [
            Product(
                name="Té verde",
                slug="te-verde",
                description="Té importado",
                price_cents=8000,
                stock=5,
                status=ProductStatus.active,
                category_id=category.id,
            ),
            Product(
                name="Café descontinuado",
                slug="cafe-desc",
                description="ya no",
                price_cents=1000,
                stock=0,
                status=ProductStatus.inactive,
                category_id=category.id,
            ),
        ]
    )
    db.commit()


def test_list_categories(client: TestClient, category: Category) -> None:
    resp = client.get("/api/v1/categories")
    assert resp.status_code == 200
    data = resp.json()
    assert any(c["slug"] == "bebidas" for c in data)


def test_list_products_only_active(
    client: TestClient, db: Session, category: Category, product: Product
) -> None:
    _seed_more(db, category)
    resp = client.get("/api/v1/products")
    assert resp.status_code == 200
    body = resp.json()
    slugs = {item["slug"] for item in body["items"]}
    assert "cafe-250g" in slugs
    assert "te-verde" in slugs
    assert "cafe-desc" not in slugs


def test_list_products_search(
    client: TestClient, db: Session, category: Category, product: Product
) -> None:
    _seed_more(db, category)
    resp = client.get("/api/v1/products", params={"q": "té"})
    body = resp.json()
    assert len(body["items"]) == 1
    assert body["items"][0]["slug"] == "te-verde"


def test_list_products_pagination(
    client: TestClient, db: Session, category: Category, product: Product
) -> None:
    _seed_more(db, category)
    resp = client.get("/api/v1/products", params={"page": 1, "page_size": 1})
    body = resp.json()
    assert body["page"] == 1
    assert body["page_size"] == 1
    assert len(body["items"]) == 1
    assert body["total"] >= 2


def test_get_product_by_slug(client: TestClient, product: Product) -> None:
    resp = client.get(f"/api/v1/products/{product.slug}")
    assert resp.status_code == 200
    assert resp.json()["slug"] == product.slug


def test_inactive_product_returns_404(
    client: TestClient, db: Session, product: Product
) -> None:
    product.status = ProductStatus.inactive
    db.commit()
    resp = client.get(f"/api/v1/products/{product.slug}")
    assert resp.status_code == 404
    assert resp.json()["code"] == "not_found"
