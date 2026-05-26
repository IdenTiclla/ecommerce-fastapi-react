from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, computed_field
from app.models.order import OrderStatus


class OrderItemCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0)


class OrderItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    quantity: int
    price_cents: int
    product_name: str
    product_slug: str
    thumbnail_url: str | None = None

    @computed_field
    @property
    def price(self) -> Decimal:
        return (Decimal(self.price_cents) / Decimal(100)).quantize(Decimal("0.01"))


class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=1, max_length=120)
    customer_phone: str = Field(min_length=1, max_length=40)
    delivery_method: str = Field(min_length=1, max_length=20)  # "envio" o "retiro"
    delivery_address: str | None = None
    notes: str | None = None
    items: list[OrderItemCreate] = Field(min_length=1)


class OrderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    token: str
    customer_name: str
    customer_phone: str
    delivery_method: str
    delivery_address: str | None = None
    notes: str | None = None
    status: OrderStatus
    subtotal_cents: int
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemRead]

    @computed_field
    @property
    def subtotal(self) -> Decimal:
        return (Decimal(self.subtotal_cents) / Decimal(100)).quantize(Decimal("0.01"))


class OrderAdminRead(OrderRead):
    pass


class OrderStatusUpdate(BaseModel):
    status: OrderStatus
