import json
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app import store
from app.llm.gemini_client import generate_feedback, generate_reply
from app.prompts import FEEDBACK_INSTRUCTIONS, OPENERS, build_system_prompt
from app.rag.retrieval import retrieve

router = APIRouter(prefix="/sessions", tags=["sessions"])

SessionType = Literal["small_talk", "interview", "academic", "debate"]


class StartSessionRequest(BaseModel):
    user_id: UUID
    session_type: SessionType


class MessageRequest(BaseModel):
    message: str


def _as_text(value) -> str:
    return "\n".join(str(v) for v in value) if isinstance(value, list) else str(value) if value is not None else ""


def _compute_stats(history: list[dict]) -> tuple[int, float]:
    user_turns = [m["content"] for m in history if m["role"] == "user"]
    message_count = len(user_turns)
    avg_user_length = round(
        sum(len(m.split()) for m in user_turns) / message_count, 1
    ) if message_count else 0.0
    return message_count, avg_user_length


@router.post("")
def start_session(body: StartSessionRequest):
    session = store.create_session(str(body.user_id), body.session_type)
    opener = OPENERS[body.session_type]
    system_prompt = build_system_prompt(body.session_type, retrieve(opener, k=4))
    opening_message = generate_reply(system_prompt, [], opener)
    store.update_transcript(session["id"], [{"role": "assistant", "content": opening_message}])
    return {**session, "opening_message": opening_message}


@router.post("/{session_id}/messages")
def send_message(session_id: UUID, body: MessageRequest):
    row = store.get_session(str(session_id))
    if not row:
        raise HTTPException(status_code=404, detail="Session not found")

    history = json.loads(row["transcript"]) if row["transcript"] else []
    system_prompt = build_system_prompt(row["session_type"], retrieve(body.message, k=4))
    reply = generate_reply(system_prompt, history, body.message)

    history.append({"role": "user", "content": body.message})
    history.append({"role": "assistant", "content": reply})
    store.update_transcript(str(session_id), history)
    return {"reply": reply}


@router.patch("/{session_id}/end")
def end_session(session_id: UUID):
    row = store.get_session(str(session_id))
    if not row:
        raise HTTPException(status_code=404, detail="Session not found")

    history = json.loads(row["transcript"]) if row["transcript"] else []
    if not any(m["role"] == "user" for m in history):
        raise HTTPException(status_code=400, detail="Send at least one message before ending")

    ended = store.end_session(str(session_id))
    message_count, avg_user_length = _compute_stats(history)

    transcript_text = "\n".join(f"{m['role']}: {m['content']}" for m in history)
    feedback_prompt = FEEDBACK_INSTRUCTIONS.format(session_type=row["session_type"])
    feedback = generate_feedback(feedback_prompt, transcript_text)

    saved = store.create_feedback(
        str(session_id),
        summary=_as_text(feedback.get("summary")),
        strengths=_as_text(feedback.get("strengths")),
        improvement_areas=_as_text(feedback.get("improvement_areas")),
        score=int(feedback.get("score", 5)),
        key_moments=_as_text(feedback.get("key_moments")),
        message_count=message_count,
        avg_user_length=avg_user_length,
    )
    return {**saved, "ended_at": ended["ended_at"]}


@router.get("/{session_id}/transcript")
def get_transcript(session_id: UUID):
    transcript = store.get_transcript(str(session_id))
    if transcript is None:
        raise HTTPException(status_code=404, detail="Session not found or empty")
    return transcript
