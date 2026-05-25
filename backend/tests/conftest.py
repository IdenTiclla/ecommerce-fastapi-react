from __future__ import annotations

import os
import tempfile
from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

os.environ["DATABASE_URL"] = "sqlite+pysqlite:///:memory:"
os.environ["JWT_SECRET"] = "test-secret"
os.environ["APP_ENV"] = "test"

from app import models  # noqa: E402,F401  (register mappers)
from app.api.deps import db_session  # noqa: E402
from app.core import db as core_db  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.main import create_app  # noqa: E402
from app.models import AdminUser, Category, Product, ProductStatus  # noqa: E402


@pytest.fixture()
def tmp_media(monkeypatch: pytest.MonkeyPatch) -> Generator[Path, None, None]:
    with tempfile.TemporaryDirectory() as d:
        from app.core.config import settings

        monkeypatch.setattr(settings, "media_root", d, raising=False)
        yield Path(d)


@pytest.fixture()
def db_engine():
    from sqlalchemy.pool import StaticPool
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    core_db.Base.metadata.create_all(engine)
    try:
        yield engine
    finally:
        core_db.Base.metadata.drop_all(engine)
        engine.dispose()


@pytest.fixture()
def session_factory(db_engine):
    return sessionmaker(bind=db_engine, autoflush=False, autocommit=False, future=True)


@pytest.fixture()
def db(session_factory) -> Generator[Session, None, None]:
    s = session_factory()
    try:
        yield s
    finally:
        s.close()


@pytest.fixture()
def app(session_factory, tmp_media):
    app = create_app()

    def _override() -> Generator[Session, None, None]:
        s = session_factory()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[db_session] = _override
    return app


@pytest.fixture()
def client(app) -> Generator[TestClient, None, None]:
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def admin(db: Session) -> AdminUser:
    user = AdminUser(username="admin", password_hash=hash_password("secret123"))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture()
def auth_headers(client: TestClient, admin: AdminUser) -> dict[str, str]:
    resp = client.post("/api/v1/auth/login", json={"username": "admin", "password": "secret123"})
    assert resp.status_code == 200, resp.text
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


@pytest.fixture()
def category(db: Session) -> Category:
    c = Category(name="Bebidas", slug="bebidas")
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@pytest.fixture()
def product(db: Session, category: Category) -> Product:
    p = Product(
        name="Café 250g",
        slug="cafe-250g",
        description="Café de altura",
        price_cents=12500,
        stock=10,
        status=ProductStatus.active,
        category_id=category.id,
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return p
