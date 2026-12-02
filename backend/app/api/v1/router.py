
from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin_orders,
    admin_customers,
    banners,
    blog,
    categories,
    newsletter,
    dashboard,
    orders,
    products,
    public_categories,
    public_products,
    storage,
)

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(products.router)
api_router.include_router(public_products.router)
api_router.include_router(categories.router)
api_router.include_router(public_categories.router)
api_router.include_router(storage.router)
api_router.include_router(banners.router)
api_router.include_router(blog.router)
api_router.include_router(orders.router)
api_router.include_router(dashboard.router)
api_router.include_router(admin_orders.router)
api_router.include_router(admin_customers.router)
api_router.include_router(newsletter.router)
