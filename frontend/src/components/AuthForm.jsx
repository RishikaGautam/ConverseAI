import { useState } from "react";
import { login, signup } from "../api/client";

const GOALS = [
  { value: "small_talk", label: "Small talk" },
  { value: "interview", label: "Interview skills" },
  { value: "academic", label: "Academic discussion" },
];

export default function AuthForm({ onAuthed }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [goal, setGoal] = useState(GOALS[0].value);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user =
        mode === "login"
          ? await login(username, password)
          : await signup(username, password, goal);
      onAuthed(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>ConverseAI</h1>
        <p className="subtitle">
          {mode === "login" ? "Sign in to continue" : "Create your account"}
        </p>

        <form onSubmit={handleSubmit}>
          <div className="auth-fields">
            <label>
              Username
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="your_username"
                autoComplete="username"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
              />
            </label>
            {mode === "signup" && (
              <label>
                What do you want to improve?
                <select value={goal} onChange={(e) => setGoal(e.target.value)}>
                  {GOALS.map((g) => (
                    <option key={g.value} value={g.value}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {error && <p className="error-msg" style={{ marginBottom: "0.75rem" }}>{error}</p>}

          <div className="auth-actions">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "…" : mode === "login" ? "Log in" : "Create account"}
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(null); }}
            >
              {mode === "login" ? "No account? Sign up" : "Have an account? Log in"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
