from typing import Literal

import bcrypt
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app import store

router = APIRouter(prefix="/auth", tags=["auth"])


class SignupRequest(BaseModel):
    username: str
    password: str
    goal: Literal["interview", "small_talk", "academic"]


class LoginRequest(BaseModel):
    username: str
    password: str


@router.post("/signup")
def signup(body: SignupRequest):
    try:
        password_hash = bcrypt.hashpw(body.password.encode(), bcrypt.gensalt()).decode()
        return store.create_user(body.username, password_hash, body.goal)
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))


@router.post("/login")
def login(body: LoginRequest):
    user = store.get_user_by_username(body.username)
    if not user or not bcrypt.checkpw(body.password.encode(), user["password_hash"].encode()):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    return {"id": user["id"], "username": user["username"], "goal": user["goal"]}
