from __future__ import annotations

from datetime import timedelta

from fastapi.testclient import TestClient

from app.core.security import create_access_token


def test_login_success(client: TestClient, admin) -> None:
    resp = client.post(
        "/api/v1/auth/login", json={"username": "admin", "password": "secret123"}
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["token_type"].lower() == "bearer"
    assert isinstance(body["access_token"], str) and body["access_token"]


def test_login_wrong_password(client: TestClient, admin) -> None:
    resp = client.post(
        "/api/v1/auth/login", json={"username": "admin", "password": "wrong"}
    )
    assert resp.status_code == 401
    body = resp.json()
    assert body["code"] == "unauthorized"


def test_login_unknown_user(client: TestClient) -> None:
    resp = client.post(
        "/api/v1/auth/login", json={"username": "nobody", "password": "whatever"}
    )
    assert resp.status_code == 401


def test_admin_requires_token(client: TestClient) -> None:
    resp = client.get("/api/v1/admin/products")
    assert resp.status_code == 401


def test_expired_token_rejected(client: TestClient, admin) -> None:
    token = create_access_token("admin", expires_minutes=-1)
    resp = client.get(
        "/api/v1/admin/products", headers={"Authorization": f"Bearer {token}"}
    )
    assert resp.status_code == 401


def test_invalid_token_rejected(client: TestClient) -> None:
    resp = client.get(
        "/api/v1/admin/products", headers={"Authorization": "Bearer not-a-jwt"}
    )
    assert resp.status_code == 401
