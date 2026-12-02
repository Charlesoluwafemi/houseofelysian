
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.dependencies import (
    get_current_admin,
    get_current_user,
)
from app.api.v1.router import api_router
from app.core.config import settings
from app.models.user import UserProfile


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Backend API for House Of Elysian.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/")
async def root():
    return {
        "message": "Welcome to House Of Elysian API",
        "status": "running",
    }


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
    }


@app.get("/api/v1/auth/me")
async def get_my_profile(
    current_user: UserProfile = Depends(get_current_user),
):
    return {
        "id": str(current_user.id),
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "phone": current_user.phone,
        "is_admin": current_user.is_admin,
    }


@app.get("/api/v1/auth/admin-check")
async def check_admin_access(
    current_admin: UserProfile = Depends(get_current_admin),
):
    return {
        "message": "Administrator access confirmed.",
        "user_id": str(current_admin.id),
        "is_admin": True,
    }
