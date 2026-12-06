import sqlite3
import secrets

DB_NAME = "arena.db"


def get_conn():
    conn = sqlite3.connect(DB_NAME, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_conn()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS arenas (
            code TEXT PRIMARY KEY,
            owner_tg_id TEXT,
            owner_name TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            arena_code TEXT NOT NULL,
            question_text TEXT NOT NULL,
            opt1 TEXT NOT NULL,
            opt2 TEXT NOT NULL,
            opt3 TEXT NOT NULL,
            correct_idx INTEGER NOT NULL,
            FOREIGN KEY (arena_code) REFERENCES arenas(code)
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            arena_code TEXT NOT NULL,
            player_tg_id TEXT NOT NULL,
            player_name TEXT NOT NULL,
            score INTEGER NOT NULL DEFAULT 0,
            total INTEGER NOT NULL DEFAULT 0,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(arena_code, player_tg_id),
            FOREIGN KEY (arena_code) REFERENCES arenas(code)
        )
    """)

    conn.commit()
    conn.close()


def generate_unique_code() -> str:
    conn = get_conn()
    cur = conn.cursor()
    while True:
        code = secrets.token_urlsafe(5)[:7]
        row = cur.execute("SELECT 1 FROM arenas WHERE code = ?", (code,)).fetchone()
        if not row:
            conn.close()
            return code