import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import Product
from app.models.order import Order, OrderStatus


def test_create_order_success(client: TestClient, db: Session, product: Product):
    # Stock inicial es 10
    initial_stock = product.stock
    assert initial_stock == 10

    payload = {
        "customer_name": "Juan Perez",
        "customer_phone": "+591 77712345",
        "delivery_method": "envio",
        "delivery_address": "Av. Principal 123",
        "notes": "Llamar al llegar",
        "items": [{"product_id": product.id, "quantity": 3}],
    }

    # Crear pedido
    resp = client.post("/api/v1/orders", json=payload)
    assert resp.status_code == 201, resp.text
    data = resp.json()

    assert data["id"] is not None
    assert data["token"] is not None
    assert data["customer_name"] == "Juan Perez"
    assert data["delivery_method"] == "envio"
    assert data["status"] == "pending"
    assert data["subtotal_cents"] == product.price_cents * 3
    assert len(data["items"]) == 1
    assert data["items"][0]["product_id"] == product.id
    assert data["items"][0]["quantity"] == 3

    # Verificar decremento de stock
    db.refresh(product)
    assert product.stock == 7


def test_create_order_out_of_stock(client: TestClient, db: Session, product: Product):
    payload = {
        "customer_name": "Maria Lopez",
        "customer_phone": "+591 77754321",
        "delivery_method": "retiro",
        "items": [{"product_id": product.id, "quantity": 12}],  # Stock es 10
    }

    # Intentar comprar más de lo disponible
    resp = client.post("/api/v1/orders", json=payload)
    assert resp.status_code == 400, resp.text
    assert "Stock insuficiente" in resp.json()["detail"]

    # El stock debe permanecer intacto
    db.refresh(product)
    assert product.stock == 10


def test_track_order_secure(client: TestClient, db: Session, product: Product):
    # Crear pedido primero
    payload = {
        "customer_name": "Juan Perez",
        "customer_phone": "+591 77712345",
        "delivery_method": "envio",
        "items": [{"product_id": product.id, "quantity": 1}],
    }
    create_resp = client.post("/api/v1/orders", json=payload)
    assert create_resp.status_code == 201
    order_data = create_resp.json()

    # Rastrear con token válido
    track_resp = client.get(
        f"/api/v1/orders/{order_data['id']}", params={"token": order_data["token"]}
    )
    assert track_resp.status_code == 200
    assert track_resp.json()["id"] == order_data["id"]

    # Rastrear con token inválido
    bad_track_resp = client.get(
        f"/api/v1/orders/{order_data['id']}", params={"token": "invalid-uuid-token"}
    )
    assert bad_track_resp.status_code == 404


def test_admin_list_orders(
    client: TestClient, db: Session, auth_headers: dict[str, str], product: Product
):
    # Crear un par de pedidos
    for i in range(2):
        payload = {
            "customer_name": f"Cliente {i}",
            "customer_phone": "77700000",
            "delivery_method": "retiro",
            "items": [{"product_id": product.id, "quantity": 1}],
        }
        client.post("/api/v1/orders", json=payload)

    # Listar como administrador
    resp = client.get("/api/v1/admin/orders", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] >= 2
    assert len(data["items"]) >= 2


def test_admin_update_status_and_stock_return(
    client: TestClient, db: Session, auth_headers: dict[str, str], product: Product
):
    # Stock inicial = 10
    db.refresh(product)
    assert product.stock == 10

    # Crear pedido de 4 café
    payload = {
        "customer_name": "Pedro",
        "customer_phone": "77711111",
        "delivery_method": "envio",
        "items": [{"product_id": product.id, "quantity": 4}],
    }
    create_resp = client.post("/api/v1/orders", json=payload)
    order_id = create_resp.json()["id"]

    # Stock baja a 6
    db.refresh(product)
    assert product.stock == 6

    # Completar pedido
    resp = client.patch(
        f"/api/v1/admin/orders/{order_id}/status",
        json={"status": "completed"},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "completed"

    # Stock sigue en 6
    db.refresh(product)
    assert product.stock == 6

    # Cancelar pedido
    cancel_resp = client.patch(
        f"/api/v1/admin/orders/{order_id}/status",
        json={"status": "cancelled"},
        headers=auth_headers,
    )
    assert cancel_resp.status_code == 200
    assert cancel_resp.json()["status"] == "cancelled"

    # Stock sube de vuelta a 10
    db.refresh(product)
    assert product.stock == 10


def test_admin_reactivate_stock_check(
    client: TestClient, db: Session, auth_headers: dict[str, str], product: Product
):
    # Crear pedido
    payload = {
        "customer_name": "Reactivar",
        "customer_phone": "77722222",
        "delivery_method": "retiro",
        "items": [{"product_id": product.id, "quantity": 8}],
    }
    create_resp = client.post("/api/v1/orders", json=payload)
    order_id = create_resp.json()["id"]

    # Stock baja a 2
    db.refresh(product)
    assert product.stock == 2

    # Cancelar pedido (Devuelve stock a 10)
    client.patch(
        f"/api/v1/admin/orders/{order_id}/status",
        json={"status": "cancelled"},
        headers=auth_headers,
    )
    db.refresh(product)
    assert product.stock == 10

    # Comprar stock disponible por otro lado (Ej. comprar 5 unidades)
    payload_other = {
        "customer_name": "Otro Cliente",
        "customer_phone": "77733333",
        "delivery_method": "retiro",
        "items": [{"product_id": product.id, "quantity": 5}],
    }
    client.post("/api/v1/orders", json=payload_other)
    db.refresh(product)
    assert product.stock == 5  # Quedan 5 café

    # Intentar reactivar el primer pedido (requiere 8 unidades, pero solo quedan 5)
    reactivate_resp = client.patch(
        f"/api/v1/admin/orders/{order_id}/status",
        json={"status": "pending"},
        headers=auth_headers,
    )
    assert reactivate_resp.status_code == 400
    assert "Stock insuficiente" in reactivate_resp.json()["detail"]
