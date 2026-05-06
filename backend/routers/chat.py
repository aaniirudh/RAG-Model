from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List

from rag.pipeline import query_rag_stream, summarize_docs, suggest_questions

router = APIRouter()


class HistoryMessage(BaseModel):
    role: str   # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    session_id: str = "default"
    mode: str = "rag"           # rag | chat | code | search
    history: List[HistoryMessage] = []


@router.post("/chat")
async def chat(req: ChatRequest):
    """Stream a response as Server-Sent Events."""
    history = [{"role": h.role, "content": h.content} for h in req.history]
    return StreamingResponse(
        query_rag_stream(req.message, mode=req.mode, history=history),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/summarize")
async def summarize():
    """Stream a summary of all indexed documents."""
    return StreamingResponse(
        summarize_docs(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/suggest")
async def suggest():
    """Return 4 suggested questions for indexed documents."""
    return await suggest_questions()
