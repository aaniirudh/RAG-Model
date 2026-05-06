"""
RAG pipeline using google-genai (new SDK) for streaming.
Supports modes: rag | chat | code | search
"""
import json
import logging
import os
import re
from typing import AsyncGenerator, Dict, List

from google import genai
from google.genai import types

from .ingestion import retrieve

logger = logging.getLogger(__name__)

SYSTEMS: Dict[str, str] = {
    "rag": (
        "You are a helpful RAG assistant. Answer questions based on the provided document context. "
        "Always ground your answer in the retrieved context. "
        "If the context doesn't contain enough information, say so clearly. "
        "Be concise but thorough. Use markdown formatting where appropriate."
    ),
    "chat": (
        "You are a helpful, knowledgeable AI assistant. Answer questions clearly and concisely. "
        "Use markdown formatting where helpful — headings, bold, lists, code blocks."
    ),
    "code": (
        "You are an expert programming assistant. Help with code questions, debugging, explanations, "
        "and implementation. Always wrap code in fenced code blocks with the correct language tag "
        "(e.g. ```python). Explain your reasoning. Prefer concise, correct, idiomatic code."
    ),
    "search": (
        "You are a helpful assistant with access to live web search. "
        "Answer questions using current information from the web. "
        "Be concise and accurate. Use markdown formatting."
    ),
}


def _build_contents(question: str, history: List[Dict], context: str = "") -> list:
    """Build Gemini contents list from conversation history + current message."""
    contents = []
    for h in history:
        # Gemini uses "model" not "assistant"
        role = "model" if h.get("role") == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": h["content"]}]})

    user_text = (
        f"Context from documents:\n\n{context}\n\n---\n\nQuestion: {question}"
        if context
        else question
    )
    contents.append({"role": "user", "parts": [{"text": user_text}]})
    return contents


async def query_rag_stream(
    question: str,
    mode: str = "rag",
    history: List[Dict] = None,
) -> AsyncGenerator[str, None]:
    """Retrieve context (if rag mode) and stream Gemini response as SSE."""
    if history is None:
        history = []

    api_key = os.environ.get("GEMINI_API_KEY", "")
    client = genai.Client(api_key=api_key)
    system = SYSTEMS.get(mode, SYSTEMS["rag"])
    sources: List[Dict] = []

    # --- Build prompt / contents ---
    if mode == "rag":
        sources = retrieve(question, top_k=4)
        if sources:
            context = "\n---\n".join(
                f"[Source: {s['file']} | Relevance: {s['score']:.0%}]\n{s['text']}"
                for s in sources
            )
        else:
            context = "No documents have been uploaded yet."
        contents = _build_contents(question, history, context)
    else:
        contents = _build_contents(question, history)

    # --- Config (search mode gets Google Search grounding) ---
    if mode == "search":
        config = types.GenerateContentConfig(
            system_instruction=system,
            tools=[types.Tool(google_search=types.GoogleSearch())],
        )
    else:
        config = types.GenerateContentConfig(system_instruction=system)

    # --- Stream ---
    web_links: List[Dict] = []
    seen_urls: set = set()

    try:
        async for chunk in await client.aio.models.generate_content_stream(
            model="gemini-2.5-flash",
            contents=contents,
            config=config,
        ):
            if chunk.text:
                yield f"data: {json.dumps({'type': 'token', 'content': chunk.text})}\n\n"

            # Collect grounding metadata (search mode)
            if mode == "search":
                try:
                    candidates = getattr(chunk, "candidates", None) or []
                    for candidate in candidates:
                        gm = getattr(candidate, "grounding_metadata", None)
                        if not gm:
                            continue
                        for gc in getattr(gm, "grounding_chunks", None) or []:
                            web = getattr(gc, "web", None)
                            if not web:
                                continue
                            url   = getattr(web, "uri",   None)
                            title = getattr(web, "title", None)
                            if url and url not in seen_urls:
                                seen_urls.add(url)
                                web_links.append({"url": url, "title": title or url})
                except Exception:
                    pass  # grounding metadata is best-effort

    except Exception as e:
        logger.error(f"Gemini error: {e}")
        err = str(e).lower()
        if "resource_exhausted" in err or "spending cap" in err or "429" in err:
            msg = "⚠️ Gemini API spending cap reached. Get a new free API key at aistudio.google.com/apikey and update backend/.env"
        elif any(k in err for k in ("api", "key", "auth")):
            msg = "⚠️ Invalid or missing GEMINI_API_KEY — add it to backend/.env"
        else:
            msg = f"Error: {e}"
        yield f"data: {json.dumps({'type': 'token', 'content': msg})}\n\n"

    yield f"data: {json.dumps({'type': 'sources', 'content': sources})}\n\n"
    if web_links:
        yield f"data: {json.dumps({'type': 'links', 'content': web_links})}\n\n"
    yield f"data: {json.dumps({'type': 'done'})}\n\n"


async def summarize_docs() -> AsyncGenerator[str, None]:
    """Stream a summary of all currently indexed documents."""
    from .ingestion import _get_collection

    api_key = os.environ.get("GEMINI_API_KEY", "")
    client = genai.Client(api_key=api_key)

    collection = _get_collection()
    if collection.count() == 0:
        yield f"data: {json.dumps({'type': 'token', 'content': 'No documents are indexed yet.'})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"
        return

    results = collection.get(limit=30, include=["documents", "metadatas"])
    docs = results.get("documents", [])
    metas = results.get("metadatas", [])

    # Group chunks by file
    by_file: Dict[str, List[str]] = {}
    for doc, meta in zip(docs, metas):
        fname = meta.get("file_name", "unknown")
        by_file.setdefault(fname, []).append(doc)

    context_parts = []
    for fname, chunks in by_file.items():
        excerpt = " ".join(chunks[:6])[:2000]
        context_parts.append(f"### {fname}\n{excerpt}")
    context = "\n\n".join(context_parts)

    prompt = (
        "Summarize the following document(s) concisely. "
        "For each document provide: a short title, the main topic, and 3-4 bullet-point key takeaways.\n\n"
        f"{context}"
    )

    try:
        async for chunk in await client.aio.models.generate_content_stream(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="You are a concise, accurate document summarizer."
            ),
        ):
            if chunk.text:
                yield f"data: {json.dumps({'type': 'token', 'content': chunk.text})}\n\n"
    except Exception as e:
        yield f"data: {json.dumps({'type': 'token', 'content': f'Error: {e}'})}\n\n"

    yield f"data: {json.dumps({'type': 'done'})}\n\n"


async def suggest_questions() -> Dict:
    """Generate 4 suggested questions based on indexed documents."""
    from .ingestion import _get_collection

    api_key = os.environ.get("GEMINI_API_KEY", "")
    client = genai.Client(api_key=api_key)

    collection = _get_collection()
    if collection.count() == 0:
        return {"questions": []}

    results = collection.get(limit=10, include=["documents"])
    docs = results.get("documents", [])
    context = " ".join(docs[:5])[:1500]

    prompt = (
        "Based on the following document content, generate exactly 4 interesting and specific "
        "questions a user might want to ask. Return ONLY a JSON array of 4 strings, no other text.\n\n"
        f"Content:\n{context}"
    )

    try:
        resp = await client.aio.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
        )
        text = resp.text.strip()
        match = re.search(r"\[.*?\]", text, re.DOTALL)
        if match:
            questions = json.loads(match.group())
            return {"questions": questions[:4]}
    except Exception as e:
        logger.error(f"suggest_questions error: {e}")

    return {"questions": []}
