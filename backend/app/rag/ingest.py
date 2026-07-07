import os

DOCS_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "data", "converseAIdocs")


def load_corpus() -> dict[str, str]:
    """Read every text file in converseAIdocs into memory, keyed by filename."""
    corpus = {}
    for filename in os.listdir(DOCS_DIR):
        if not filename.endswith(".txt"):
            continue
        path = os.path.join(DOCS_DIR, filename)
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            corpus[filename] = f.read()
    return corpus
