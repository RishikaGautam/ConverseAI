from uuid import UUID

from fastapi import APIRouter, HTTPException

from app import store

router = APIRouter(prefix="/feedback", tags=["feedback"])


@router.get("/users/{user_id}/sessions")
def list_sessions(user_id: UUID):
    return store.get_sessions_with_feedback(str(user_id))


@router.get("/sessions/{session_id}")
def get_feedback(session_id: UUID):
    fb = store.get_feedback_for_session(str(session_id))
    if not fb:
        raise HTTPException(status_code=404, detail="No feedback for this session yet")
    return fb
