from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, computed_field

from app.models.product import ProductStatus
from app.schemas.category import CategoryRead


class ProductImageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    image_url: str
    sort_order: int


class ProductBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    price_cents: int = Field(ge=0)
    stock: int = Field(ge=0)
    status: ProductStatus

    @computed_field  # type: ignore[misc]
    @property
    def price(self) -> Decimal:
        return (Decimal(self.price_cents) / Decimal(100)).quantize(Decimal("0.01"))


class ProductListItem(ProductBase):
    category: CategoryRead
    thumbnail_url: str | None = None
    images: list[ProductImageRead] = []


class ProductRead(ProductBase):
    description: str | None = None
    category: CategoryRead
    images: list[ProductImageRead] = []
