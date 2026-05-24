from __future__ import annotations

import io
import struct
import zlib
from pathlib import Path

from fastapi.testclient import TestClient

from app.models import Product


def _png_bytes(size: int = 1) -> bytes:
    sig = b"\x89PNG\r\n\x1a\n"

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(
            ">I", zlib.crc32(tag + data) & 0xFFFFFFFF
        )

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    raw = b"".join(b"\x00" + b"\xff\x00\x00" * size for _ in range(size))
    idat = zlib.compress(raw)
    return sig + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")


def test_upload_image_success(
    client: TestClient, auth_headers, product: Product, tmp_media: Path
) -> None:
    resp = client.post(
        f"/api/v1/admin/products/{product.id}/images",
        headers=auth_headers,
        files={"file": ("p.png", io.BytesIO(_png_bytes()), "image/png")},
        data={"sort_order": "1"},
    )
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["image_url"].startswith("/media/products/")
    saved = tmp_media / "products" / str(product.id)
    assert saved.exists() and any(saved.iterdir())


def test_upload_image_rejects_bad_extension(
    client: TestClient, auth_headers, product: Product
) -> None:
    resp = client.post(
        f"/api/v1/admin/products/{product.id}/images",
        headers=auth_headers,
        files={"file": ("evil.exe", io.BytesIO(b"MZ"), "application/octet-stream")},
    )
    assert resp.status_code == 400


def test_upload_image_rejects_bad_content_type(
    client: TestClient, auth_headers, product: Product
) -> None:
    resp = client.post(
        f"/api/v1/admin/products/{product.id}/images",
        headers=auth_headers,
        files={"file": ("p.png", io.BytesIO(_png_bytes()), "text/plain")},
    )
    assert resp.status_code == 400


def test_upload_image_rejects_empty(
    client: TestClient, auth_headers, product: Product
) -> None:
    resp = client.post(
        f"/api/v1/admin/products/{product.id}/images",
        headers=auth_headers,
        files={"file": ("p.png", io.BytesIO(b""), "image/png")},
    )
    assert resp.status_code == 400


def test_upload_image_requires_auth(client: TestClient, product: Product) -> None:
    resp = client.post(
        f"/api/v1/admin/products/{product.id}/images",
        files={"file": ("p.png", io.BytesIO(_png_bytes()), "image/png")},
    )
    assert resp.status_code == 401
