from collections.abc import Generator

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.security import decode_access_token
from app.models import AdminUser
from app.repositories.admin_repo import AdminRepository
from app.services.catalog_service import CatalogService


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=True)


def db_session() -> Generator[Session, None, None]:
    yield from get_db()


def catalog_service(db: Session = Depends(db_session)) -> CatalogService:
    return CatalogService(db)


def get_current_admin(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(db_session),
) -> AdminUser:
    creds_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid authentication credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_access_token(token)
    except ValueError as exc:
        raise creds_error from exc

    username = payload.get("sub")
    if not isinstance(username, str):
        raise creds_error

    admin = AdminRepository(db).get_by_username(username)
    if admin is None:
        raise creds_error
    return admin
