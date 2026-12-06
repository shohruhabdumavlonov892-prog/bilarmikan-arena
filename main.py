from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List
from database import init_db, get_conn, generate_unique_code

app = FastAPI(title="Bilarmikan Arena")
init_db()

app.mount("/static", StaticFiles(directory="static"), name="static")


class QuestionCreateInput(BaseModel):
    question_text: str
    opt1: str
    opt2: str
    opt3: str
    correct_idx: int


class CreateArenaRequest(BaseModel):
    owner_tg_id: str
    owner_name: str
    questions: List[QuestionCreateInput]


class SubmitAnswersRequest(BaseModel):
    player_tg_id: str
    player_name: str
    selected_indices: List[int]


@app.get("/")
def serve_index():
    return FileResponse("static/index.html")


@app.post("/api/arena")
def create_arena(req: CreateArenaRequest):
    clean_name = req.owner_name.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Ism bo'sh bo'lmasligi kerak")

    cleaned_qs = []
    for q in req.questions:
        qt = q.question_text.strip()
        o1 = q.opt1.strip()
        o2 = q.opt2.strip()
        o3 = q.opt3.strip()
        idx = q.correct_idx if q.correct_idx in (0, 1, 2) else 0
        if qt and o1 and o2 and o3:
            cleaned_qs.append((qt, o1, o2, o3, idx))

    if len(cleaned_qs) < 1:
        raise HTTPException(status_code=400, detail="Kamida 1 ta to'liq savol kiriting")

    code = generate_unique_code()
    conn = get_conn()
    cur = conn.cursor()

    cur.execute(
        "INSERT INTO arenas (code, owner_tg_id, owner_name) VALUES (?, ?, ?)",
        (code, req.owner_tg_id, clean_name),
    )

    for qt, o1, o2, o3, idx in cleaned_qs:
        cur.execute(
            """
            INSERT INTO questions (arena_code, question_text, opt1, opt2, opt3, correct_idx)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (code, qt, o1, o2, o3, idx),
        )

    conn.commit()
    conn.close()
    return {"code": code, "owner_name": clean_name, "questions_count": len(cleaned_qs)}


@app.get("/api/arena/{code}")
def get_arena(code: str):
    conn = get_conn()
    cur = conn.cursor()

    arena = cur.execute(
        "SELECT code, owner_name FROM arenas WHERE code = ?", (code,)
    ).fetchone()
    if not arena:
        conn.close()
        raise HTTPException(status_code=404, detail="Sahifa topilmadi")

    qs = cur.execute(
        """
        SELECT id, question_text, opt1, opt2, opt3
        FROM questions
        WHERE arena_code = ?
        ORDER BY id ASC
        """,
        (code,),
    ).fetchall()

    leaders = cur.execute(
        """
        SELECT player_name, score, total
        FROM attempts
        WHERE arena_code = ?
        ORDER BY score DESC, updated_at ASC
        """,
        (code,),
    ).fetchall()

    conn.close()

    return {
        "code": arena["code"],
        "owner_name": arena["owner_name"],
        "questions": [
            {
                "id": r["id"],
                "question_text": r["question_text"],
                "options": [r["opt1"], r["opt2"], r["opt3"]],
            }
            for r in qs
        ],
        "leaders": [
            {"player_name": r["player_name"], "score": r["score"], "total": r["total"]}
            for r in leaders
        ],
    }


@app.post("/api/arena/{code}/submit")
def submit_answers(code: str, req: SubmitAnswersRequest):
    player_name = req.player_name.strip() or "Do'st"
    conn = get_conn()
    cur = conn.cursor()

    arena = cur.execute("SELECT code FROM arenas WHERE code = ?", (code,)).fetchone()
    if not arena:
        conn.close()
        raise HTTPException(status_code=404, detail="Sahifa topilmadi")

    qs = cur.execute(
        "SELECT correct_idx FROM questions WHERE arena_code = ? ORDER BY id ASC",
        (code,),
    ).fetchall()

    total = len(qs)
    score = 0
    for i, q in enumerate(qs):
        chosen = req.selected_indices[i] if i < len(req.selected_indices) else -1
        if chosen == q["correct_idx"]:
            score += 1

    cur.execute(
        """
        INSERT INTO attempts (arena_code, player_tg_id, player_name, score, total, updated_at)
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(arena_code, player_tg_id) DO UPDATE SET
            player_name = excluded.player_name,
            score = excluded.score,
            total = excluded.total,
            updated_at = CURRENT_TIMESTAMP
        """,
        (code, req.player_tg_id, player_name, score, total),
    )

    conn.commit()
    conn.close()
    return {"score": score, "total": total, "player_name": player_name}