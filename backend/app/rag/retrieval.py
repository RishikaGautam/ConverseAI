import hashlib
import os
import pickle

import numpy as np
from dotenv import load_dotenv
from google import genai

from app.rag.ingest import load_corpus

load_dotenv()

client = genai.Client(api_key=os.getenv("GOOGLE_API_KEY"))

EMBEDDING_MODEL = "gemini-embedding-001"
CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200
BATCH_SIZE = 100

CACHE_PATH = os.path.join(os.path.dirname(__file__), ".cache", "index.pkl")

_index: list[dict] | None = None


def _chunk_text(text: str) -> list[str]:
    chunks = []
    start = 0
    while start < len(text):
        chunk = text[start:start + CHUNK_SIZE].strip()
        if chunk:
            chunks.append(chunk)
        start += CHUNK_SIZE - CHUNK_OVERLAP
    return chunks


def _corpus_hash(corpus: dict[str, str]) -> str:
    digest = hashlib.sha256()
    for source in sorted(corpus):
        digest.update(source.encode())
        digest.update(corpus[source].encode())
    return digest.hexdigest()


def _embed(texts: list[str]) -> list[list[float]]:
    result = client.models.embed_content(model=EMBEDDING_MODEL, contents=texts)
    return [e.values for e in result.embeddings]


def build_index(force: bool = False) -> list[dict]:
    """Chunk + embed converseAIdocs, caching the result to disk keyed by corpus content hash."""
    global _index
    if _index is not None and not force:
        return _index

    corpus = load_corpus()
    corpus_hash = _corpus_hash(corpus)

    if not force and os.path.exists(CACHE_PATH):
        with open(CACHE_PATH, "rb") as f:
            cached = pickle.load(f)
        if cached.get("corpus_hash") == corpus_hash:
            _index = cached["chunks"]
            return _index

    chunks = []
    for source, text in corpus.items():
        for chunk_text in _chunk_text(text):
            chunks.append({"source": source, "text": chunk_text})

    for i in range(0, len(chunks), BATCH_SIZE):
        batch = chunks[i:i + BATCH_SIZE]
        for chunk, embedding in zip(batch, _embed([c["text"] for c in batch])):
            chunk["embedding"] = np.array(embedding)

    os.makedirs(os.path.dirname(CACHE_PATH), exist_ok=True)
    with open(CACHE_PATH, "wb") as f:
        pickle.dump({"corpus_hash": corpus_hash, "chunks": chunks}, f)

    _index = chunks
    return _index


def retrieve(query: str, k: int = 4) -> list[str]:
    """Return the k chunks most relevant to query. Returns [] if the index isn't ready yet."""
    if _index is None:
        return []
    index = _index
    query_embedding = np.array(_embed([query])[0])

    def score(chunk: dict) -> float:
        v = chunk["embedding"]
        return float(np.dot(v, query_embedding) / (np.linalg.norm(v) * np.linalg.norm(query_embedding)))

    top = sorted(index, key=score, reverse=True)[:k]
    return [c["text"] for c in top]
