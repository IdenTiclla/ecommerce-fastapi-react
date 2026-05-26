import re

from pydantic import BaseModel, Field, field_validator

from app.models.product import ProductStatus


SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def _validate_slug(value: str) -> str:
    if not SLUG_RE.match(value):
        raise ValueError("Slug must be lowercase letters, digits and hyphens (e.g. 'my-item').")
    return value


class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    slug: str = Field(min_length=1, max_length=140)
    parent_id: int | None = None

    @field_validator("slug")
    @classmethod
    def slug_format(cls, v: str) -> str:
        return _validate_slug(v)


class CategoryUpdate(CategoryCreate):
    pass


class ProductCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    slug: str = Field(min_length=1, max_length=180)
    description: str | None = None
    price_cents: int = Field(ge=0)
    stock: int = Field(ge=0)
    status: ProductStatus = ProductStatus.active
    category_id: int

    @field_validator("slug")
    @classmethod
    def slug_format(cls, v: str) -> str:
        return _validate_slug(v)


class ProductUpdate(ProductCreate):
    pass


class StockUpdate(BaseModel):
    stock: int = Field(ge=0)


class StatusUpdate(BaseModel):
    status: ProductStatus
