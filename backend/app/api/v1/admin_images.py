import os
import secrets
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import db_session, get_current_admin
from app.core.config import settings
from app.repositories.product_repo import ProductRepository
from app.schemas.product import ProductImageRead


router = APIRouter(tags=["admin"], dependencies=[Depends(get_current_admin)])


ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB


@router.post(
    "/admin/products/{product_id}/images",
    response_model=ProductImageRead,
    status_code=status.HTTP_201_CREATED,
)
async def upload_image(
    product_id: int,
    file: UploadFile = File(...),
    sort_order: int = Form(default=0, ge=0),
    db: Session = Depends(db_session),
) -> ProductImageRead:
    repo = ProductRepository(db)
    product = repo.get(product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")

    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Unsupported file extension")
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported content type")

    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(status_code=413, detail="File too large (max 5MB)")
    if not contents:
        raise HTTPException(status_code=400, detail="Empty file")

    media_root = Path(settings.media_root)
    product_dir = media_root / "products" / str(product_id)
    product_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{secrets.token_urlsafe(12)}{ext}"
    dest = product_dir / filename
    dest.write_bytes(contents)

    relative_url = f"{settings.media_url.rstrip('/')}/products/{product_id}/{filename}"
    image = repo.add_image(product_id=product_id, image_url=relative_url, sort_order=sort_order)
    db.commit()
    db.refresh(image)
    return ProductImageRead.model_validate(image)


@router.delete("/admin/images/{image_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_image(image_id: int, db: Session = Depends(db_session)) -> None:
    repo = ProductRepository(db)
    image = repo.get_image(image_id)
    if image is None:
        raise HTTPException(status_code=404, detail="Image not found")

    media_url_prefix = settings.media_url.rstrip("/") + "/"
    if image.image_url.startswith(media_url_prefix):
        relative = image.image_url[len(media_url_prefix):]
        candidate = Path(settings.media_root) / relative
        try:
            if candidate.is_file():
                os.remove(candidate)
        except OSError:
            pass

    repo.delete_image(image)
    db.commit()
