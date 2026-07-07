// Empty string = relative URLs = same origin (production, single deployment)
// Set VITE_API_URL=http://localhost:8000 in frontend/.env.local for local dev
const API_URL = import.meta.env.VITE_API_URL ?? "";

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request to ${path} failed (${res.status})`);
  }
  return res.json();
}

export function signup(username, password, goal) {
  return request("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ username, password, goal }),
  });
}

export function login(username, password) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export function startSession(userId, sessionType) {
  return request("/sessions", {
    method: "POST",
    body: JSON.stringify({ user_id: userId, session_type: sessionType }),
  });
}

export function sendMessage(sessionId, message) {
  return request(`/sessions/${sessionId}/messages`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

export function endSession(sessionId) {
  return request(`/sessions/${sessionId}/end`, { method: "PATCH" });
}

export function listSessions(userId) {
  return request(`/feedback/users/${userId}/sessions`);
}

export function getFeedback(sessionId) {
  return request(`/feedback/sessions/${sessionId}`);
}

export function getTranscript(sessionId) {
  return request(`/sessions/${sessionId}/transcript`);
}

export function checkHealth() {
  return request("/health");
}
