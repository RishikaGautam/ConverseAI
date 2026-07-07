import { useEffect, useState } from "react";
import { getTranscript, listSessions } from "../api/client";

function scoreClass(score) {
  if (!score) return "";
  if (score >= 8) return "score-high";
  if (score >= 5) return "score-mid";
  return "score-low";
}

function SessionCard({ session }) {
  const [open, setOpen] = useState(false);
  const [transcript, setTranscript] = useState(null);
  const [loadingTranscript, setLoadingTranscript] = useState(false);

  async function toggle() {
    setOpen(!open);
    if (!open && !transcript) {
      setLoadingTranscript(true);
      try {
        setTranscript(await getTranscript(session.id));
      } catch {
        setTranscript([]);
      } finally {
        setLoadingTranscript(false);
      }
    }
  }

  return (
    <div className="history-card">
      <div className="history-card-header" onClick={toggle}>
        <div className="history-card-left">
          <span className={`badge badge-${session.session_type}`}>
            {session.session_type.replace("_", " ")}
          </span>
          <span className="history-date">
            {new Date(session.started_at).toLocaleString(undefined, {
              month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
            })}
          </span>
        </div>
        <div className="history-card-right">
          {session.score != null && (
            <div className={`history-score-sm ${scoreClass(session.score)}`}>
              {session.score}
            </div>
          )}
          <span className="expand-icon">{open ? "▲" : "▼"}</span>
        </div>
      </div>

      {open && (
        <div className="history-card-body">
          {session.summary && (
            <div className="history-body-section">
              <h4>Summary</h4>
              <p>{session.summary}</p>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "1rem" }}>
            {session.strengths && (
              <div className="history-body-section">
                <h4>✓ Strengths</h4>
                <p>{session.strengths}</p>
              </div>
            )}
            {session.improvement_areas && (
              <div className="history-body-section">
                <h4>↑ Improve</h4>
                <p>{session.improvement_areas}</p>
              </div>
            )}
          </div>

          {session.key_moments && (
            <div className="history-body-section">
              <h4>Key moments</h4>
              <p>{session.key_moments}</p>
            </div>
          )}

          {(session.message_count > 0 || session.avg_user_length > 0) && (
            <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem" }}>
              {session.message_count > 0 && (
                <span className="stat-chip">Turns: <strong>{session.message_count}</strong></span>
              )}
              {session.avg_user_length > 0 && (
                <span className="stat-chip">Avg words: <strong>{session.avg_user_length}</strong></span>
              )}
            </div>
          )}

          {transcript !== null && transcript.length > 0 && (
            <div className="history-body-section">
              <h4>Conversation</h4>
              {loadingTranscript
                ? <p>Loading…</p>
                : transcript.map((m, i) => (
                    <div key={i} className={`transcript-bubble ${m.role}`}>
                      <div className="tb-label">{m.role === "assistant" ? "AI" : "You"}</div>
                      {m.content}
                    </div>
                  ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SessionHistory({ userId }) {
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    listSessions(userId)
      .then(setSessions)
      .catch((err) => setError(err.message));
  }, [userId]);

  if (error) return <p className="error-msg">{error}</p>;
  if (!sessions) return <p style={{ color: "var(--text-muted)" }}>Loading…</p>;
  if (sessions.length === 0)
    return <p style={{ color: "var(--text-muted)" }}>No past sessions yet — start one above!</p>;

  return (
    <div className="history-list">
      {sessions.map((s) => (
        <SessionCard key={s.id} session={s} />
      ))}
    </div>
  );
}
