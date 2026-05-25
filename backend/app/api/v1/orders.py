from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import db_session
from app.models.order import Order
from app.repositories.order_repo import OrderRepository, OutOfStockError
from app.schemas.order import OrderCreate, OrderItemRead, OrderRead

router = APIRouter(
    prefix="/orders",
    tags=["orders"],
)


def serialize_order(order: Order) -> OrderRead:
    items = []
    for item in order.items:
        items.append(
            OrderItemRead(
                id=item.id,
                product_id=item.product_id,
                quantity=item.quantity,
                price_cents=item.price_cents,
                product_name=item.product.name if item.product else "Producto Desconocido",
                product_slug=item.product.slug if item.product else "",
                thumbnail_url=item.product.images[0].image_url if item.product and item.product.images else None,
            )
        )
    return OrderRead(
        id=order.id,
        token=order.token,
        customer_name=order.customer_name,
        customer_phone=order.customer_phone,
        delivery_method=order.delivery_method,
        delivery_address=order.delivery_address,
        notes=order.notes,
        status=order.status,
        subtotal_cents=order.subtotal_cents,
        created_at=order.created_at,
        updated_at=order.updated_at,
        items=items,
    )


@router.post("", response_model=OrderRead, status_code=status.HTTP_201_CREATED)
def create_order(
    payload: OrderCreate,
    db: Session = Depends(db_session),
) -> OrderRead:
    repo = OrderRepository(db)
    try:
        order = repo.create_order(payload)
        db.commit()
        return serialize_order(order)
    except OutOfStockError as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    except ValueError as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error inesperado al crear el pedido: {str(e)}",
        )


@router.get("/{order_id}", response_model=OrderRead)
def track_order(
    order_id: int,
    token: str = Query(..., description="UUID token for order tracking authorization"),
    db: Session = Depends(db_session),
) -> OrderRead:
    repo = OrderRepository(db)
    order = repo.get_by_token(order_id, token)
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pedido no encontrado o token inválido.",
        )
    return serialize_order(order)
