from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.deps import db_session
from app.core.rate_limit import limiter
from app.core.security import create_access_token, verify_password
from app.repositories.admin_repo import AdminRepository
from app.schemas.auth import LoginRequest, Token

router = APIRouter(prefix="/auth", tags=["auth"])


def _rate_limit(func):
    if limiter is None:
        return func
    return limiter.limit("5/minute")(func)


@router.post("/login", response_model=Token)
@_rate_limit
def login(request: Request, payload: LoginRequest, db: Session = Depends(db_session)) -> Token:
    admin = AdminRepository(db).get_by_username(payload.username)
    if admin is None or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )
    return Token(access_token=create_access_token(admin.username))
