import os
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

_bearer = HTTPBearer(auto_error=False)


def create_access_token(subject: str, claims: dict[str, Any] | None = None, expires_minutes: int | None = None) -> str:
    now = datetime.now(timezone.utc)
    expiry = expires_minutes if expires_minutes is not None else int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
    payload: dict[str, Any] = {"sub": subject, "iat": now, "exp": now + timedelta(minutes=expiry)}
    if claims:
        payload.update(claims)
        payload.update({"sub": subject, "iat": now, "exp": now + timedelta(minutes=expiry)})
    return jwt.encode(payload, os.getenv("JWT_SECRET", "development-only-change-me"), algorithm=os.getenv("JWT_ALGORITHM", "HS256"))


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        return jwt.decode(
            token,
            os.getenv("JWT_SECRET", "development-only-change-me"),
            algorithms=[os.getenv("JWT_ALGORITHM", "HS256")],
        )
    except JWTError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired access token") from exc


def require_user(credentials: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> dict[str, Any]:
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Bearer token required")
    claims = decode_access_token(credentials.credentials)
    if not claims.get("sub"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token subject is required")
    return claims
