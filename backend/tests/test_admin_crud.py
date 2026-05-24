from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import Category, Product


def test_admin_endpoints_require_auth(client: TestClient) -> None:
    for resp in [
        client.post("/api/v1/admin/categories", json={"name": "X", "slug": "x"}),
        client.get("/api/v1/admin/products"),
    ]:
        assert resp.status_code == 401


def test_category_create_update_delete(client: TestClient, auth_headers) -> None:
    create = client.post(
        "/api/v1/admin/categories",
        json={"name": "Snacks", "slug": "snacks"},
        headers=auth_headers,
    )
    assert create.status_code == 201, create.text
    cat_id = create.json()["id"]

    dup = client.post(
        "/api/v1/admin/categories",
        json={"name": "Snacks", "slug": "snacks"},
        headers=auth_headers,
    )
    assert dup.status_code == 409

    upd = client.put(
        f"/api/v1/admin/categories/{cat_id}",
        json={"name": "Snacks 2", "slug": "snacks"},
        headers=auth_headers,
    )
    assert upd.status_code == 200
    assert upd.json()["name"] == "Snacks 2"

    deletion = client.delete(
        f"/api/v1/admin/categories/{cat_id}", headers=auth_headers
    )
    assert deletion.status_code == 204


def test_delete_category_with_products_blocked(
    client: TestClient, auth_headers, category: Category, product: Product
) -> None:
    resp = client.delete(
        f"/api/v1/admin/categories/{category.id}", headers=auth_headers
    )
    assert resp.status_code == 409
    assert resp.json()["code"] == "conflict"


def test_product_full_lifecycle(
    client: TestClient, auth_headers, category: Category
) -> None:
    payload = {
        "name": "Galletas",
        "slug": "galletas",
        "description": "rico",
        "price_cents": 500,
        "stock": 20,
        "status": "active",
        "category_id": category.id,
    }
    create = client.post("/api/v1/admin/products", json=payload, headers=auth_headers)
    assert create.status_code == 201, create.text
    pid = create.json()["id"]

    upd = client.put(
        f"/api/v1/admin/products/{pid}",
        json={**payload, "name": "Galletas dulces", "price_cents": 600},
        headers=auth_headers,
    )
    assert upd.status_code == 200
    assert upd.json()["name"] == "Galletas dulces"
    assert upd.json()["price_cents"] == 600

    stock = client.patch(
        f"/api/v1/admin/products/{pid}/stock",
        json={"stock": 3},
        headers=auth_headers,
    )
    assert stock.status_code == 200
    assert stock.json()["stock"] == 3

    status_resp = client.patch(
        f"/api/v1/admin/products/{pid}/status",
        json={"status": "inactive"},
        headers=auth_headers,
    )
    assert status_resp.status_code == 200
    assert status_resp.json()["status"] == "inactive"

    deletion = client.delete(
        f"/api/v1/admin/products/{pid}", headers=auth_headers
    )
    assert deletion.status_code == 204


def test_product_validation_errors(
    client: TestClient, auth_headers, category: Category
) -> None:
    resp = client.post(
        "/api/v1/admin/products",
        json={
            "name": "Bad",
            "slug": "Not Valid Slug",
            "price_cents": -10,
            "stock": -1,
            "status": "active",
            "category_id": category.id,
        },
        headers=auth_headers,
    )
    assert resp.status_code == 422
    assert resp.json()["code"] == "validation_error"


def test_create_product_unknown_category(client: TestClient, auth_headers) -> None:
    resp = client.post(
        "/api/v1/admin/products",
        json={
            "name": "Nada",
            "slug": "nada",
            "price_cents": 100,
            "stock": 1,
            "status": "active",
            "category_id": 9999,
        },
        headers=auth_headers,
    )
    assert resp.status_code == 400
