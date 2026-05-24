from fastapi import APIRouter, Depends

from app.api.deps import catalog_service
from app.schemas import CategoryRead
from app.services.catalog_service import CatalogService

router = APIRouter(prefix="/categories", tags=["public"])


@router.get("", response_model=list[CategoryRead])
def list_categories(service: CatalogService = Depends(catalog_service)) -> list[CategoryRead]:
    return [CategoryRead.model_validate(c) for c in service.list_categories()]
