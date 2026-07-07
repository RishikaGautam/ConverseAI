import os
import threading
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.routes import auth, feedback, sessions

STATIC_DIR = Path(__file__).parent.parent / "static"


@asynccontextmanager
async def lifespan(app: FastAPI):
    threading.Thread(target=_build_index_bg, daemon=True).start()
    yield


def _build_index_bg():
    try:
        from app.rag.retrieval import build_index
        build_index()
    except Exception as e:
        print(f"[RAG] index build failed: {e}")


app = FastAPI(title="ConverseAI", lifespan=lifespan)

_origins = ["http://localhost:5173"]
if os.getenv("FRONTEND_URL"):
    _origins.append(os.getenv("FRONTEND_URL"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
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


# ── Serve React app (only when frontend has been built) ──────────────────────
if STATIC_DIR.is_dir():
    assets_dir = STATIC_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        # Serve any static file that exists (e.g. vite.svg, favicon.ico)
        candidate = STATIC_DIR / full_path
        if candidate.is_file():
            return FileResponse(candidate)
        # Everything else → hand off to React Router
        return FileResponse(STATIC_DIR / "index.html")
