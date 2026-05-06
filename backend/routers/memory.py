"""
Per-user, per-mode conversation memory.
GET    /memory/{mode}  — load saved messages
POST   /memory/{mode}  — save messages (full replace)
DELETE /memory/{mode}  — clear memory for a mode

Works with both Supabase and SQLite fallback via db.py helpers.
"""
from typing import List

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from db import load_memory, save_memory, delete_memory
from routers.auth import get_current_user

router = APIRouter(prefix="/memory", tags=["memory"])

VALID_MODES = {"chat", "rag", "code", "search"}


class SaveRequest(BaseModel):
    messages: List[dict]


@router.get("/{mode}")
def get_memory(mode: str, user: dict = Depends(get_current_user)):
    if mode not in VALID_MODES:
        return {"messages": []}
    msgs = load_memory(user["id"], mode)
    return {"messages": msgs}


@router.post("/{mode}")
def post_memory(mode: str, req: SaveRequest, user: dict = Depends(get_current_user)):
    if mode not in VALID_MODES:
        return {"ok": False}
    save_memory(user["id"], mode, req.messages)
    return {"ok": True}


@router.delete("/{mode}")
def del_memory(mode: str, user: dict = Depends(get_current_user)):
    if mode not in VALID_MODES:
        return {"ok": False}
    delete_memory(user["id"], mode)
    return {"ok": True}
