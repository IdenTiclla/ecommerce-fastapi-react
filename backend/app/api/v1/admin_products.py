from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import db_session, get_current_admin
from app.models import Product
from app.repositories.category_repo import CategoryRepository
from app.repositories.product_repo import ProductRepository
from app.schemas import Paginated
from app.schemas.admin import ProductCreate, ProductUpdate, StatusUpdate, StockUpdate
from app.schemas.category import CategoryRead
from app.schemas.product import ProductImageRead, ProductListItem, ProductRead

router = APIRouter(
    prefix="/admin/products",
    tags=["admin"],
    dependencies=[Depends(get_current_admin)],
)


def _serialize(product: Product) -> ProductRead:
    return ProductRead(
        id=product.id,
        name=product.name,
        slug=product.slug,
        description=product.description,
        price_cents=product.price_cents,
        stock=product.stock,
        status=product.status,
        category=CategoryRead.model_validate(product.category),
        images=[ProductImageRead.model_validate(i) for i in product.images],
    )


def _ensure_category_exists(db: Session, category_id: int) -> None:
    if CategoryRepository(db).get(category_id) is None:
        raise HTTPException(status_code=400, detail="Category does not exist")


@router.get("", response_model=Paginated[ProductListItem])
def list_products(
    q: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(db_session),
) -> Paginated[ProductListItem]:
    result = ProductRepository(db).list(query=q, status=None, page=page, page_size=page_size)
    items = [
        ProductListItem(
            id=p.id,
            name=p.name,
            slug=p.slug,
            price_cents=p.price_cents,
            stock=p.stock,
            status=p.status,
            category=CategoryRead.model_validate(p.category),
            thumbnail_url=(p.images[0].image_url if p.images else None),
        )
        for p in result.items
    ]
    return Paginated[ProductListItem](
        items=items, total=result.total, page=result.page, page_size=result.page_size
    )


@router.get("/{product_id}", response_model=ProductRead)
def get_product(product_id: int, db: Session = Depends(db_session)) -> ProductRead:
    product = ProductRepository(db).get(product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return _serialize(product)


@router.post("", response_model=ProductRead, status_code=status.HTTP_201_CREATED)
def create_product(payload: ProductCreate, db: Session = Depends(db_session)) -> ProductRead:
    repo = ProductRepository(db)
    if repo.get_by_slug(payload.slug):
        raise HTTPException(status_code=409, detail="Slug already in use")
    _ensure_category_exists(db, payload.category_id)
    product = repo.create(
        Product(
            name=payload.name,
            slug=payload.slug,
            description=payload.description,
            price_cents=payload.price_cents,
            stock=payload.stock,
            status=payload.status,
            category_id=payload.category_id,
        )
    )
    db.commit()
    db.refresh(product)
    return _serialize(product)


@router.put("/{product_id}", response_model=ProductRead)
def update_product(
    product_id: int, payload: ProductUpdate, db: Session = Depends(db_session)
) -> ProductRead:
    repo = ProductRepository(db)
    product = repo.get(product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")

    if payload.slug != product.slug and repo.get_by_slug(payload.slug):
        raise HTTPException(status_code=409, detail="Slug already in use")
    if payload.category_id != product.category_id:
        _ensure_category_exists(db, payload.category_id)

    product.name = payload.name
    product.slug = payload.slug
    product.description = payload.description
    product.price_cents = payload.price_cents
    product.stock = payload.stock
    product.status = payload.status
    product.category_id = payload.category_id
    db.commit()
    db.refresh(product)
    return _serialize(product)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(product_id: int, db: Session = Depends(db_session)) -> None:
    repo = ProductRepository(db)
    product = repo.get(product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    repo.delete(product)
    db.commit()


@router.patch("/{product_id}/status", response_model=ProductRead)
def patch_status(
    product_id: int, payload: StatusUpdate, db: Session = Depends(db_session)
) -> ProductRead:
    repo = ProductRepository(db)
    product = repo.get(product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    product.status = payload.status
    db.commit()
    db.refresh(product)
    return _serialize(product)


@router.patch("/{product_id}/stock", response_model=ProductRead)
def patch_stock(
    product_id: int, payload: StockUpdate, db: Session = Depends(db_session)
) -> ProductRead:
    repo = ProductRepository(db)
    product = repo.get(product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    product.stock = payload.stock
    db.commit()
    db.refresh(product)
    return _serialize(product)
