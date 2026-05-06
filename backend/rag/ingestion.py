"""
Document ingestion using google-genai embeddings + ChromaDB directly.
No llama-index — fully compatible with Python 3.9.
"""
import os
import re
import logging
from pathlib import Path
from typing import List, Tuple

import chromadb
from google import genai
from google.genai import types

logger = logging.getLogger(__name__)

DATA_DIR = Path(__file__).parent.parent / "data"
CHROMA_DIR = Path(__file__).parent.parent / "chroma_db"
CHUNK_SIZE = 600
CHUNK_OVERLAP = 80

_chroma_client = None
_collection = None


def _get_collection():
    global _chroma_client, _collection
    if _collection is None:
        CHROMA_DIR.mkdir(parents=True, exist_ok=True)
        _chroma_client = chromadb.PersistentClient(path=str(CHROMA_DIR))
        _collection = _chroma_client.get_or_create_collection(
            "rag_docs",
            metadata={"hnsw:space": "cosine"},
        )
    return _collection


def _read_file(path: Path) -> str:
    """Extract plain text from PDF or text file."""
    ext = path.suffix.lower()
    if ext == ".pdf":
        try:
            from PyPDF2 import PdfReader
            reader = PdfReader(str(path))
            return "\n".join(p.extract_text() or "" for p in reader.pages)
        except Exception as e:
            logger.warning(f"PDF read error {path.name}: {e}")
            return ""
    else:
        for enc in ("utf-8", "latin-1"):
            try:
                return path.read_text(encoding=enc)
            except Exception:
                continue
        return ""


def _chunk_text(text: str, source: str) -> List[Tuple[str, dict]]:
    """Split text into overlapping chunks."""
    text = re.sub(r"\s+", " ", text).strip()
    chunks = []
    start = 0
    idx = 0
    while start < len(text):
        end = start + CHUNK_SIZE
        chunk = text[start:end]
        if chunk.strip():
            chunks.append((chunk, {"file_name": source, "chunk_idx": idx}))
        start += CHUNK_SIZE - CHUNK_OVERLAP
        idx += 1
    return chunks


def _embed(texts: List[str]) -> List[List[float]]:
    """Generate embeddings using Gemini text-embedding-004."""
    client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY", ""))
    result = client.models.embed_content(
        model="models/text-embedding-004",
        contents=texts,
    )
    return [e.values for e in result.embeddings]


def build_index():
    """Re-index all files in DATA_DIR into ChromaDB."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    # Wipe and recreate collection
    global _chroma_client, _collection
    CHROMA_DIR.mkdir(parents=True, exist_ok=True)
    _chroma_client = chromadb.PersistentClient(path=str(CHROMA_DIR))
    try:
        _chroma_client.delete_collection("rag_docs")
    except Exception:
        pass
    _collection = _chroma_client.get_or_create_collection(
        "rag_docs", metadata={"hnsw:space": "cosine"}
    )

    supported = {".pdf", ".txt", ".md", ".csv"}
    files = [f for f in DATA_DIR.iterdir() if f.is_file() and f.suffix.lower() in supported]

    if not files:
        logger.info("No documents to index.")
        return

    all_chunks, all_ids, all_meta = [], [], []
    for f in files:
        text = _read_file(f)
        if not text.strip():
            continue
        for chunk, meta in _chunk_text(text, f.name):
            chunk_id = f"{f.stem}_{meta['chunk_idx']}"
            all_chunks.append(chunk)
            all_ids.append(chunk_id)
            all_meta.append(meta)

    if not all_chunks:
        logger.info("No text extracted from documents.")
        return

    logger.info(f"Embedding {len(all_chunks)} chunks from {len(files)} file(s)…")
    BATCH = 50
    for i in range(0, len(all_chunks), BATCH):
        batch_texts = all_chunks[i:i + BATCH]
        batch_ids   = all_ids[i:i + BATCH]
        batch_meta  = all_meta[i:i + BATCH]
        embeddings  = _embed(batch_texts)
        _collection.add(
            ids=batch_ids,
            embeddings=embeddings,
            documents=batch_texts,
            metadatas=batch_meta,
        )

    logger.info("Indexing complete.")


def retrieve(query: str, top_k: int = 4) -> List[dict]:
    """Return top-k chunks relevant to query."""
    collection = _get_collection()
    if collection.count() == 0:
        return []

    q_embed = _embed([query])[0]
    results = collection.query(
        query_embeddings=[q_embed],
        n_results=min(top_k, collection.count()),
        include=["documents", "metadatas", "distances"],
    )

    out = []
    docs = results.get("documents", [[]])[0]
    metas = results.get("metadatas", [[]])[0]
    dists = results.get("distances", [[]])[0]
    for doc, meta, dist in zip(docs, metas, dists):
        score = max(0.0, 1.0 - dist)
        out.append({"text": doc, "score": round(score, 3), "file": meta.get("file_name", "unknown")})
    return out
