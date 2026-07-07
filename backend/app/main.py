import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import auth, feedback, sessions


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Build the RAG index in the background so the first session isn't blocked
    threading.Thread(target=_build_index_bg, daemon=True).start()
    yield


def _build_index_bg():
    try:
        from app.rag.retrieval import build_index
        build_index()
    except Exception as e:
        print(f"[RAG] index build failed: {e}")


app = FastAPI(title="ConverseAI", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(sessions.router)
app.include_router(feedback.router)


@app.get("/health")
def health():
    from app.rag.retrieval import _index
    return {"status": "ok", "rag_ready": _index is not None}
