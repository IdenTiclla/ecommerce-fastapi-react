from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Category


class CategoryRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_all(self) -> list[Category]:
        return list(self.db.scalars(select(Category).order_by(Category.name)).all())

    def get(self, category_id: int) -> Category | None:
        return self.db.get(Category, category_id)

    def get_by_slug(self, slug: str) -> Category | None:
        return self.db.scalar(select(Category).where(Category.slug == slug))

    def get_by_name(self, name: str) -> Category | None:
        return self.db.scalar(select(Category).where(Category.name == name))

    def create(self, *, name: str, slug: str, parent_id: int | None = None) -> Category:
        category = Category(name=name, slug=slug, parent_id=parent_id)
        self.db.add(category)
        self.db.flush()
        return category

    def update(self, category: Category, *, name: str, slug: str, parent_id: int | None = None) -> Category:
        category.name = name
        category.slug = slug
        category.parent_id = parent_id
        self.db.flush()
        return category

    def delete(self, category: Category) -> None:
        self.db.delete(category)
        self.db.flush()

    def has_products(self, category_id: int) -> bool:
        from app.models import Product

        return (
            self.db.scalar(select(Product.id).where(Product.category_id == category_id).limit(1))
            is not None
        )
