# ConverseAI

An AI tool to help you practice small talk, interviews, and academic discussion.

## How it works

1. **Login** — create a username/password account. New users answer a quick survey of
   their goal: improve interview skills, small talk, or academic discussion.
2. **Home** — choose to start a practice session, or review past sessions and feedback.
3. **Practice session** — have a live conversation with an AI agent. The agent's
   questions and persona are grounded in `backend/data/converseAIdocs`, a corpus of
   conversation/interview-skills reference material, via retrieval-augmented generation.
4. **Review past sessions** — see feedback (strengths + improvement areas) for each past
   session, tagged by type (small talk / interview / academic / debate).

## Repo structure

```
backend/    FastAPI app: auth, sessions, feedback routes; Gemini + RAG over converseAIdocs
frontend/   Vite + React app
database/   Postgres schema (schema.sql)
```

## Setup

### Backend

```
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in DATABASE_URL and GOOGLE_API_KEY
python main.py          # runs on http://localhost:8000
```

Apply `database/schema.sql` to your Postgres instance (e.g. via `psql` or the Supabase
SQL editor) before starting the backend.

### Frontend

```
cd frontend
npm install
cp .env.example .env   # set VITE_API_URL if not using the default
npm run dev             # runs on http://localhost:5173
```
