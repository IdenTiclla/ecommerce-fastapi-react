from fastapi import APIRouter

from app.api.v1 import admin_categories, admin_images, admin_products, auth, categories, products, orders, admin_orders

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router)
api_router.include_router(categories.router)
api_router.include_router(products.router)
api_router.include_router(orders.router)
api_router.include_router(admin_categories.router)
api_router.include_router(admin_products.router)
api_router.include_router(admin_images.router)
api_router.include_router(admin_orders.router)

__all__ = ["api_router"]
