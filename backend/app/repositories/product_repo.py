from dataclasses import dataclass

from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import Category, Product, ProductImage, ProductStatus


@dataclass
class ProductListResult:
    items: list[Product]
    total: int
    page: int
    page_size: int


class ProductRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, product_id: int) -> Product | None:
        return self.db.get(Product, product_id)

    def get_by_slug(self, slug: str, *, with_images: bool = True) -> Product | None:
        stmt: Select[tuple[Product]] = select(Product).where(Product.slug == slug)
        if with_images:
            stmt = stmt.options(selectinload(Product.images))
        return self.db.scalar(stmt)

    def list(
        self,
        *,
        category_slug: str | None = None,
        query: str | None = None,
        status: ProductStatus | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> ProductListResult:
        stmt = select(Product).options(selectinload(Product.images))
        count_stmt = select(func.count(Product.id))

        if category_slug:
            stmt = stmt.join(Category).where(Category.slug == category_slug)
            count_stmt = count_stmt.join(Category).where(Category.slug == category_slug)

        if query:
            like = f"%{query.lower()}%"
            cond = or_(func.lower(Product.name).like(like), func.lower(Product.description).like(like))
            stmt = stmt.where(cond)
            count_stmt = count_stmt.where(cond)

        if status is not None:
            stmt = stmt.where(Product.status == status)
            count_stmt = count_stmt.where(Product.status == status)

        total = self.db.scalar(count_stmt) or 0
        stmt = stmt.order_by(Product.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
        items = list(self.db.scalars(stmt).all())
        return ProductListResult(items=items, total=total, page=page, page_size=page_size)

    def create(self, product: Product) -> Product:
        self.db.add(product)
        self.db.flush()
        return product

    def delete(self, product: Product) -> None:
        self.db.delete(product)
        self.db.flush()

    def add_image(self, product_id: int, image_url: str, sort_order: int = 0) -> ProductImage:
        image = ProductImage(product_id=product_id, image_url=image_url, sort_order=sort_order)
        self.db.add(image)
        self.db.flush()
        return image

    def get_image(self, image_id: int) -> ProductImage | None:
        return self.db.get(ProductImage, image_id)

    def delete_image(self, image: ProductImage) -> None:
        self.db.delete(image)
        self.db.flush()
