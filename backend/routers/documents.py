import os
import shutil
from pathlib import Path
from typing import List

from fastapi import APIRouter, UploadFile, File, HTTPException

from rag.ingestion import build_index, DATA_DIR

router = APIRouter()

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".md", ".docx", ".csv"}
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50 MB


@router.post("/documents/upload")
async def upload_document(file: UploadFile = File(...)):
    """Upload a document and re-index everything."""
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, f"File type '{ext}' not supported. Allowed: {ALLOWED_EXTENSIONS}")

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    dest = DATA_DIR / (file.filename or "upload")

    # Save file
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(400, "File too large (max 50 MB)")

    dest.write_bytes(content)

    # Rebuild index with new file included
    try:
        build_index()
    except Exception as e:
        # Don't fail the upload if indexing has a transient error
        return {"status": "uploaded", "file": file.filename, "warning": str(e)}

    return {"status": "indexed", "file": file.filename}


@router.get("/documents")
async def list_documents():
    """List all uploaded documents."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    files = []
    for f in DATA_DIR.iterdir():
        if f.is_file() and f.suffix.lower() in ALLOWED_EXTENSIONS:
            files.append({"name": f.name, "size": f.stat().st_size, "suffix": f.suffix})
    return {"documents": files}


@router.delete("/documents/{filename}")
async def delete_document(filename: str):
    """Delete a document and re-index."""
    path = DATA_DIR / filename
    if not path.exists():
        raise HTTPException(404, "File not found")
    path.unlink()
    build_index()
    return {"status": "deleted", "file": filename}
