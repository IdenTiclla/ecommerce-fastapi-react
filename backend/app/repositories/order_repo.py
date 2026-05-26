import uuid
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models import Product
from app.models.order import Order, OrderItem, OrderStatus
from app.schemas.order import OrderCreate


class OutOfStockError(Exception):
    def __init__(self, product_name: str, available: int, requested: int) -> None:
        self.product_name = product_name
        self.available = available
        self.requested = requested
        super().__init__(
            f"Stock insuficiente para '{product_name}': solicitado {requested}, disponible {available}"
        )


class OrderRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, order_id: int) -> Order | None:
        stmt = (
            select(Order)
            .where(Order.id == order_id)
            .options(
                selectinload(Order.items)
                .selectinload(OrderItem.product)
                .selectinload(Product.images)
            )
        )
        return self.db.scalar(stmt)

    def get_by_token(self, order_id: int, token: str) -> Order | None:
        stmt = (
            select(Order)
            .where(Order.id == order_id, Order.token == token)
            .options(
                selectinload(Order.items)
                .selectinload(OrderItem.product)
                .selectinload(Product.images)
            )
        )
        return self.db.scalar(stmt)

    def create_order(self, order_data: OrderCreate) -> Order:
        # Generar un token único
        token = str(uuid.uuid4())
        
        # Crear la instancia del pedido
        order = Order(
            token=token,
            customer_name=order_data.customer_name,
            customer_phone=order_data.customer_phone,
            delivery_method=order_data.delivery_method,
            delivery_address=order_data.delivery_address,
            notes=order_data.notes,
            status=OrderStatus.pending,
            subtotal_cents=0,  # Se calcula sumando los items
        )
        self.db.add(order)
        self.db.flush()  # Para obtener el id del order

        total_cents = 0
        
        # Procesar y verificar stock de cada item
        for item in order_data.items:
            # Obtener el producto bloqueándolo para escritura para evitar condiciones de carrera
            stmt = select(Product).where(Product.id == item.product_id).with_for_update()
            product = self.db.scalar(stmt)
            
            if not product:
                raise ValueError(f"Producto con ID {item.product_id} no encontrado.")
            
            if product.stock < item.quantity:
                raise OutOfStockError(product.name, product.stock, item.quantity)
            
            # Reservar stock
            product.stock -= item.quantity
            
            item_price = product.price_cents
            total_cents += item_price * item.quantity

            # Crear línea de pedido
            order_item = OrderItem(
                order_id=order.id,
                product_id=product.id,
                quantity=item.quantity,
                price_cents=item_price,
            )
            self.db.add(order_item)

        order.subtotal_cents = total_cents
        self.db.flush()
        
        # Retornar el pedido con relaciones cargadas
        return self.get(order.id)  # type: ignore[return-value]

    def list_orders(
        self,
        *,
        status: OrderStatus | None = None,
        page: int = 1,
        page_size: int = 50,
    ) -> tuple[list[Order], int]:
        stmt = (
            select(Order)
            .options(
                selectinload(Order.items)
                .selectinload(OrderItem.product)
                .selectinload(Product.images)
            )
        )
        count_stmt = select(func.count(Order.id))

        if status:
            stmt = stmt.where(Order.status == status)
            count_stmt = count_stmt.where(Order.status == status)

        total = self.db.scalar(count_stmt) or 0
        stmt = stmt.order_by(Order.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
        items = list(self.db.scalars(stmt).all())
        
        return items, total

    def update_status(self, order_id: int, new_status: OrderStatus) -> Order | None:
        # Obtener el pedido bloqueándolo para escritura
        stmt = (
            select(Order)
            .where(Order.id == order_id)
            .with_for_update()
            .options(
                selectinload(Order.items)
                .selectinload(OrderItem.product)
            )
        )
        order = self.db.scalar(stmt)
        
        if not order:
            return None

        old_status = order.status

        # Si se cancela y no estaba cancelado antes, devolver el stock
        if old_status != OrderStatus.cancelled and new_status == OrderStatus.cancelled:
            for item in order.items:
                p_stmt = select(Product).where(Product.id == item.product_id).with_for_update()
                product = self.db.scalar(p_stmt)
                if product:
                    product.stock += item.quantity

        # Si se reactiva (estaba cancelado y pasa a pendiente/completado), intentar reservar stock
        elif old_status == OrderStatus.cancelled and new_status != OrderStatus.cancelled:
            for item in order.items:
                p_stmt = select(Product).where(Product.id == item.product_id).with_for_update()
                product = self.db.scalar(p_stmt)
                if not product:
                    raise ValueError(f"Producto ID {item.product_id} no encontrado al restaurar pedido.")
                if product.stock < item.quantity:
                    raise OutOfStockError(product.name, product.stock, item.quantity)
                product.stock -= item.quantity

        order.status = new_status
        self.db.flush()
        
        return self.get(order.id)
