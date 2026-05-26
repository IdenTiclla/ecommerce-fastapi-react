from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.deps import catalog_service
from app.core.config import settings
from app.schemas import Paginated, ProductListItem, ProductRead
from app.schemas.category import CategoryRead
from app.schemas.product import ProductImageRead
from app.services.catalog_service import CatalogService

router = APIRouter(prefix="/products", tags=["public"])


def _absolute(url: str) -> str:
    if url.startswith("http://") or url.startswith("https://"):
        return url
    if url.startswith("/"):
        return url
    return f"{settings.media_url.rstrip('/')}/{url.lstrip('/')}"


def _to_list_item(product) -> ProductListItem:
    thumb = product.images[0].image_url if product.images else None
    return ProductListItem(
        id=product.id,
        name=product.name,
        slug=product.slug,
        price_cents=product.price_cents,
        stock=product.stock,
        status=product.status,
        category=CategoryRead.model_validate(product.category),
        thumbnail_url=_absolute(thumb) if thumb else None,
        images=[
            ProductImageRead(id=i.id, image_url=_absolute(i.image_url), sort_order=i.sort_order)
            for i in product.images
        ],
    )


def _to_read(product) -> ProductRead:
    return ProductRead(
        id=product.id,
        name=product.name,
        slug=product.slug,
        description=product.description,
        price_cents=product.price_cents,
        stock=product.stock,
        status=product.status,
        category=CategoryRead.model_validate(product.category),
        images=[
            ProductImageRead(id=i.id, image_url=_absolute(i.image_url), sort_order=i.sort_order)
            for i in product.images
        ],
    )


@router.get("", response_model=Paginated[ProductListItem])
def list_products(
    category: str | None = Query(default=None, description="Category slug"),
    q: str | None = Query(default=None, description="Search query"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: CatalogService = Depends(catalog_service),
) -> Paginated[ProductListItem]:
    result = service.list_products(category_slug=category, query=q, page=page, page_size=page_size)
    return Paginated[ProductListItem](
        items=[_to_list_item(p) for p in result.items],
        total=result.total,
        page=result.page,
        page_size=result.page_size,
    )


@router.get("/{slug}", response_model=ProductRead)
def get_product(slug: str, service: CatalogService = Depends(catalog_service)) -> ProductRead:
    product = service.get_active_product_by_slug(slug)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return _to_read(product)
