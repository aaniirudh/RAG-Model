"""
FastAPI backend for Lumina AI.
Endpoints:
  POST /chat            - SSE streaming (rag | chat | code | search modes)
  POST /documents/upload - Upload and index a document
  GET  /documents       - List indexed documents
  DELETE /documents/{name}
  POST /auth/register   - Create account
  POST /auth/login      - Get JWT token
  GET  /auth/me         - Verify token
  GET  /memory/{mode}   - Load conversation for logged-in user
  POST /memory/{mode}   - Save conversation
  DELETE /memory/{mode} - Clear conversation
"""
import logging
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: init DB and pre-warm the vector index."""
    logger.info("Starting Lumina backend…")
    try:
        import os
        if not os.environ.get("SUPABASE_URL"):
            from db import init_db
            init_db()
            logger.info("SQLite DB ready (Supabase not configured).")
        else:
            logger.info("Supabase configured — skipping SQLite init.")
    except Exception as e:
        logger.warning(f"DB init skipped: {e}")
    try:
        from rag.ingestion import _get_collection
        _get_collection()
        logger.info("ChromaDB collection ready.")
    except Exception as e:
        logger.warning(f"Index warm-up skipped: {e}")
    yield
    logger.info("Shutting down.")


app = FastAPI(
    title="Lumina AI Backend",
    description="Gemini 2.0 Flash · ChromaDB · Multi-mode RAG",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from routers import auth, chat, documents, memory  # noqa: E402

app.include_router(auth.router)
app.include_router(chat.router)
app.include_router(documents.router)
app.include_router(memory.router)


@app.get("/")
async def root():
    return {"status": "ok", "docs": "/docs"}


@app.get("/health")
async def health():
    return {"status": "healthy"}
