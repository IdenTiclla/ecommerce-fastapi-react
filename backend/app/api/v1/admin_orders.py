from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import db_session, get_current_admin
from app.models.order import OrderStatus
from app.repositories.order_repo import OrderRepository, OutOfStockError
from app.schemas import Paginated
from app.schemas.order import OrderAdminRead, OrderStatusUpdate
from app.api.v1.orders import serialize_order

router = APIRouter(
    prefix="/admin/orders",
    tags=["admin"],
    dependencies=[Depends(get_current_admin)],
)


@router.get("", response_model=Paginated[OrderAdminRead])
def list_orders(
    status_filter: OrderStatus | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(db_session),
) -> Paginated[OrderAdminRead]:
    repo = OrderRepository(db)
    items, total = repo.list_orders(status=status_filter, page=page, page_size=page_size)
    serialized = [serialize_order(item) for item in items]
    return Paginated[OrderAdminRead](
        items=serialized,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.patch("/{order_id}/status", response_model=OrderAdminRead)
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    db: Session = Depends(db_session),
) -> OrderAdminRead:
    repo = OrderRepository(db)
    try:
        order = repo.update_status(order_id, payload.status)
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Pedido no encontrado.",
            )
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
            detail=f"Error inesperado al actualizar el estado: {str(e)}",
        )


@router.get("/{order_id}", response_model=OrderAdminRead)
def get_order(
    order_id: int,
    db: Session = Depends(db_session),
) -> OrderAdminRead:
    repo = OrderRepository(db)
    order = repo.get(order_id)
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pedido no encontrado.",
        )
    return serialize_order(order)

