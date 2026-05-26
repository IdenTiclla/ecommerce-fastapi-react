from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import db_session, get_current_admin
from app.models import Category
from app.repositories.category_repo import CategoryRepository
from app.schemas import CategoryRead
from app.schemas.admin import CategoryCreate, CategoryUpdate

router = APIRouter(
    prefix="/admin/categories",
    tags=["admin"],
    dependencies=[Depends(get_current_admin)],
)


@router.post("", response_model=CategoryRead, status_code=status.HTTP_201_CREATED)
def create_category(payload: CategoryCreate, db: Session = Depends(db_session)) -> CategoryRead:
    repo = CategoryRepository(db)
    if repo.get_by_slug(payload.slug):
        raise HTTPException(status_code=409, detail="Slug already in use")
    if repo.get_by_name(payload.name):
        raise HTTPException(status_code=409, detail="Name already in use")
    if payload.parent_id:
        parent = repo.get(payload.parent_id)
        if not parent:
            raise HTTPException(status_code=404, detail="Parent category not found")
    category = repo.create(name=payload.name, slug=payload.slug, parent_id=payload.parent_id)
    db.commit()
    return CategoryRead.model_validate(category)


@router.put("/{category_id}", response_model=CategoryRead)
def update_category(
    category_id: int, payload: CategoryUpdate, db: Session = Depends(db_session)
) -> CategoryRead:
    repo = CategoryRepository(db)
    category = repo.get(category_id)
    if category is None:
        raise HTTPException(status_code=404, detail="Category not found")

    if payload.slug != category.slug and repo.get_by_slug(payload.slug):
        raise HTTPException(status_code=409, detail="Slug already in use")
    if payload.name != category.name and repo.get_by_name(payload.name):
        raise HTTPException(status_code=409, detail="Name already in use")

    if payload.parent_id:
        if payload.parent_id == category_id:
            raise HTTPException(status_code=400, detail="A category cannot be its own parent")
        parent = repo.get(payload.parent_id)
        if not parent:
            raise HTTPException(status_code=404, detail="Parent category not found")
        
        # Check recursive loop
        to_check = [category_id]
        while to_check:
            sub_ids = list(db.scalars(select(Category.id).where(Category.parent_id.in_(to_check))).all())
            if not sub_ids:
                break
            if payload.parent_id in sub_ids:
                raise HTTPException(status_code=400, detail="Circular parent relationship detected")
            to_check = sub_ids

    repo.update(category, name=payload.name, slug=payload.slug, parent_id=payload.parent_id)
    db.commit()
    return CategoryRead.model_validate(category)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, db: Session = Depends(db_session)) -> None:
    repo = CategoryRepository(db)
    category = repo.get(category_id)
    if category is None:
        raise HTTPException(status_code=404, detail="Category not found")
    if repo.has_products(category_id):
        raise HTTPException(status_code=409, detail="Category has products and cannot be deleted")
    repo.delete(category)
    db.commit()
