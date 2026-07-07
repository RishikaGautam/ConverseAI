# ConverseAI frontend

Vite + React app. Talks to the FastAPI backend in `../backend`.

```
npm install
cp .env.example .env   # set VITE_API_URL if the backend isn't on localhost:8000
npm run dev
```

`src/api/client.js` holds the fetch wrappers for the backend's auth/sessions/feedback
routes.
