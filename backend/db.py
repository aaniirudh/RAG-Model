"""
Database layer.

If SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set, uses Supabase PostgreSQL
for persistent storage.  Falls back to local SQLite for development / offline use.
"""
import os
import json
import sqlite3
from pathlib import Path

# ── Supabase (optional) ───────────────────────────────────────────────────────

SUPABASE_URL             = os.environ.get("SUPABASE_URL", "")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

_supabase_client = None

def _get_supabase():
    global _supabase_client
    if _supabase_client is not None:
        return _supabase_client
    if SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY:
        try:
            from supabase import create_client
            _supabase_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
            return _supabase_client
        except Exception as e:
            import logging; logging.getLogger(__name__).warning(f"Supabase client init failed: {e}")
    return None


# ── SQLite fallback ───────────────────────────────────────────────────────────

DB_PATH = Path(__file__).parent / "lumina.db"


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Create SQLite tables (used only when Supabase is not configured)."""
    with get_conn() as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id            TEXT    PRIMARY KEY,
                username      TEXT    NOT NULL,
                email         TEXT    UNIQUE NOT NULL,
                avatar_url    TEXT    DEFAULT '',
                created_at    TEXT    DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS conversations (
                id         INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id    TEXT    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                mode       TEXT    NOT NULL,
                messages   TEXT    NOT NULL DEFAULT '[]',
                updated_at TEXT    DEFAULT (datetime('now')),
                UNIQUE(user_id, mode)
            );
        """)


# ── Memory helpers (used by memory router) ────────────────────────────────────

def load_memory(user_id: str, mode: str) -> list:
    sb = _get_supabase()
    if sb:
        try:
            res = sb.table("conversations") \
                .select("messages") \
                .eq("user_id", user_id) \
                .eq("mode", mode) \
                .limit(1) \
                .execute()
            if res.data:
                msgs = res.data[0]["messages"]
                return msgs if isinstance(msgs, list) else json.loads(msgs)
        except Exception as e:
            import logging; logging.getLogger(__name__).warning(f"Supabase load_memory error: {e}")
    # SQLite fallback
    with get_conn() as conn:
        row = conn.execute(
            "SELECT messages FROM conversations WHERE user_id=? AND mode=?", (user_id, mode)
        ).fetchone()
        if row:
            return json.loads(row["messages"])
    return []


def save_memory(user_id: str, mode: str, messages: list):
    sb = _get_supabase()
    if sb:
        try:
            sb.table("conversations").upsert({
                "user_id":    user_id,
                "mode":       mode,
                "messages":   messages,
                "updated_at": "now()",
            }, on_conflict="user_id,mode").execute()
            return
        except Exception as e:
            import logging; logging.getLogger(__name__).warning(f"Supabase save_memory error: {e}")
    # SQLite fallback
    msgs_json = json.dumps(messages)
    with get_conn() as conn:
        conn.execute("""
            INSERT INTO conversations(user_id, mode, messages) VALUES(?,?,?)
            ON CONFLICT(user_id, mode) DO UPDATE SET messages=excluded.messages, updated_at=datetime('now')
        """, (user_id, mode, msgs_json))


def delete_memory(user_id: str, mode: str):
    sb = _get_supabase()
    if sb:
        try:
            sb.table("conversations") \
                .delete() \
                .eq("user_id", user_id) \
                .eq("mode", mode) \
                .execute()
            return
        except Exception as e:
            import logging; logging.getLogger(__name__).warning(f"Supabase delete_memory error: {e}")
    # SQLite fallback
    with get_conn() as conn:
        conn.execute(
            "DELETE FROM conversations WHERE user_id=? AND mode=?", (user_id, mode)
        )


def upsert_user(user_id: str, username: str, email: str, avatar_url: str = ""):
    """Ensure user row exists in local SQLite (for memory lookups when offline)."""
    sb = _get_supabase()
    if sb:
        # Supabase Auth handles the users table; we just use auth.users via RLS
        return
    with get_conn() as conn:
        conn.execute("""
            INSERT OR REPLACE INTO users(id, username, email, avatar_url)
            VALUES(?,?,?,?)
        """, (user_id, username, email, avatar_url))
