"""
Auth routes — Supabase JWT verification.

Supabase issues JWTs signed with HS256 using the project's JWT secret.
Set SUPABASE_JWT_SECRET in backend/.env (Project Settings → API → JWT Settings).

All routes that need a logged-in user call get_current_user() which decodes
the Supabase access token and returns {id, username, email, avatar_url}.
"""
import os
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt

router = APIRouter(prefix="/auth", tags=["auth"])

SUPABASE_JWT_SECRET = os.environ.get("SUPABASE_JWT_SECRET", "")
ALGORITHM = "HS256"

bearer = HTTPBearer(auto_error=False)


# ─── Token verification ────────────────────────────────────────────────────────

def _decode_supabase_token(token: str) -> dict:
    """Decode and verify a Supabase access token."""
    if not SUPABASE_JWT_SECRET:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="SUPABASE_JWT_SECRET not configured on the server.",
        )
    try:
        payload = jwt.decode(
            token,
            SUPABASE_JWT_SECRET,
            algorithms=[ALGORITHM],
            options={"verify_aud": False},   # Supabase aud = "authenticated"
        )
        return payload
    except JWTError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=f"Invalid token: {exc}")


def _payload_to_user(payload: dict) -> dict:
    meta = payload.get("user_metadata") or {}
    return {
        "id":         payload.get("sub", ""),
        "username":   meta.get("username") or meta.get("full_name") or payload.get("email", "").split("@")[0],
        "email":      payload.get("email", ""),
        "avatar_url": meta.get("avatar_url", ""),
    }


def get_current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)) -> dict:
    if not creds:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    payload = _decode_supabase_token(creds.credentials)
    return _payload_to_user(payload)


def get_optional_user(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    if not creds:
        return None
    try:
        payload = _decode_supabase_token(creds.credentials)
        return _payload_to_user(payload)
    except Exception:
        return None


# ─── /auth/me — verify the token and return user info ─────────────────────────

@router.get("/me")
def me(user: dict = Depends(get_current_user)):
    return {"id": user["id"], "username": user["username"], "email": user["email"], "avatar_url": user["avatar_url"]}
