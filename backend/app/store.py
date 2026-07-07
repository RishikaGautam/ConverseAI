"""
In-memory data store — replaces Postgres for local development.
Data is ephemeral and resets on server restart.
"""

import json
import uuid
from datetime import datetime, timezone

_users: dict[str, dict] = {}      # id -> user record
_by_username: dict[str, str] = {} # username -> id
_sessions: dict[str, dict] = {}   # id -> session record
_feedback: dict[str, dict] = {}   # session_id -> feedback record


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


# --- users ---

def create_user(username: str, password_hash: str, goal: str) -> dict:
    if username in _by_username:
        raise ValueError(f"Username '{username}' is already taken")
    user_id = str(uuid.uuid4())
    _users[user_id] = {"id": user_id, "username": username, "password_hash": password_hash, "goal": goal}
    _by_username[username] = user_id
    return {"id": user_id, "username": username, "goal": goal}


def get_user_by_username(username: str) -> dict | None:
    user_id = _by_username.get(username)
    return _users.get(user_id) if user_id else None


# --- sessions ---

def create_session(user_id: str, session_type: str) -> dict:
    session_id = str(uuid.uuid4())
    started_at = _now()
    _sessions[session_id] = {
        "id": session_id,
        "user_id": user_id,
        "session_type": session_type,
        "transcript": None,
        "started_at": started_at,
        "ended_at": None,
    }
    return {"id": session_id, "user_id": user_id, "session_type": session_type, "started_at": started_at}


def get_session(session_id: str) -> dict | None:
    return _sessions.get(session_id)


def update_transcript(session_id: str, messages: list[dict]) -> None:
    if session_id in _sessions:
        _sessions[session_id]["transcript"] = json.dumps(messages)


def end_session(session_id: str) -> dict:
    ended_at = _now()
    _sessions[session_id]["ended_at"] = ended_at
    return {"ended_at": ended_at}


# --- feedback ---

def create_feedback(
    session_id: str,
    summary: str,
    strengths: str,
    improvement_areas: str,
    score: int,
    key_moments: str,
    message_count: int,
    avg_user_length: float,
) -> dict:
    fb = {
        "id": str(uuid.uuid4()),
        "session_id": session_id,
        "summary": summary,
        "strengths": strengths,
        "improvement_areas": improvement_areas,
        "score": score,
        "key_moments": key_moments,
        "message_count": message_count,
        "avg_user_length": avg_user_length,
    }
    _feedback[session_id] = fb
    return fb


def get_transcript(session_id: str) -> list[dict] | None:
    row = _sessions.get(session_id)
    if not row or not row["transcript"]:
        return None
    return json.loads(row["transcript"])


def get_sessions_with_feedback(user_id: str) -> list[dict]:
    result = []
    for s in _sessions.values():
        if s["user_id"] == user_id:
            fb = _feedback.get(s["id"], {})
            result.append({
                "id": s["id"],
                "session_type": s["session_type"],
                "started_at": s["started_at"],
                "ended_at": s["ended_at"],
                "summary": fb.get("summary"),
                "strengths": fb.get("strengths"),
                "improvement_areas": fb.get("improvement_areas"),
                "score": fb.get("score"),
                "key_moments": fb.get("key_moments"),
                "message_count": fb.get("message_count"),
                "avg_user_length": fb.get("avg_user_length"),
            })
    return sorted(result, key=lambda s: s["started_at"], reverse=True)


def get_feedback_for_session(session_id: str) -> dict | None:
    return _feedback.get(session_id)
