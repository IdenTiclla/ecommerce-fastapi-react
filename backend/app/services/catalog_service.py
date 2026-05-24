from sqlalchemy.orm import Session

from app.models import Category, Product, ProductStatus
from app.repositories.category_repo import CategoryRepository
from app.repositories.product_repo import ProductListResult, ProductRepository


class CatalogService:
    def __init__(self, db: Session) -> None:
        self.categories = CategoryRepository(db)
        self.products = ProductRepository(db)

    def list_categories(self) -> list[Category]:
        return self.categories.list_all()

    def list_products(
        self,
        *,
        category_slug: str | None,
        query: str | None,
        page: int,
        page_size: int,
        status: ProductStatus | None = ProductStatus.active,
    ) -> ProductListResult:
        return self.products.list(
            category_slug=category_slug,
            query=query,
            status=status,
            page=page,
            page_size=page_size,
        )

    def get_active_product_by_slug(self, slug: str) -> Product | None:
        product = self.products.get_by_slug(slug)
        if product is None or product.status != ProductStatus.active:
            return None
        return product
