
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.api.dependencies import get_current_admin
from app.models.user import UserProfile
from app.services.storage_service import create_product_image_upload


router = APIRouter(
    prefix="/admin/storage",
    tags=["Admin Storage"],
)


class ProductImageUploadRequest(BaseModel):
    content_type: str


class ProductImageUploadResponse(BaseModel):
    bucket: str
    path: str
    token: str


@router.post(
    "/product-image-upload-url",
    response_model=ProductImageUploadResponse,
    status_code=status.HTTP_200_OK,
)
async def create_product_image_upload_url(
    payload: ProductImageUploadRequest,
    current_admin: UserProfile = Depends(get_current_admin),
):
    try:
        return await create_product_image_upload(
            content_type=payload.content_type,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )

    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        )
