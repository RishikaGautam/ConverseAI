function scoreClass(score) {
  if (score >= 8) return "score-high";
  if (score >= 5) return "score-mid";
  return "score-low";
}

export default function FeedbackView({ feedback, sessionType, onHome, onNewSession }) {
  const score = feedback.score ?? null;

  return (
    <div>
      <div className="feedback-header">
        {score !== null && (
          <div className={`score-circle ${scoreClass(score)}`}>{score}</div>
        )}
        <div className="feedback-header-text">
          <h2>Session feedback</h2>
          <p>
            <span className={`badge badge-${sessionType}`}>{sessionType.replace("_", " ")}</span>
            {feedback.message_count > 0 && (
              <> · {feedback.message_count} message{feedback.message_count !== 1 ? "s" : ""}</>
            )}
          </p>
        </div>
      </div>

      {(feedback.message_count > 0 || feedback.avg_user_length > 0) && (
        <div className="stats-row">
          {feedback.message_count > 0 && (
            <div className="stat-chip">
              Turns: <strong>{feedback.message_count}</strong>
            </div>
          )}
          {feedback.avg_user_length > 0 && (
            <div className="stat-chip">
              Avg words/reply: <strong>{feedback.avg_user_length}</strong>
            </div>
          )}
        </div>
      )}

      <div className="feedback-grid">
        <div className="feedback-card feedback-card-full">
          <h3>Summary</h3>
          <p>{feedback.summary}</p>
        </div>

        <div className="feedback-card">
          <h3>✓ Strengths</h3>
          <p>{feedback.strengths}</p>
        </div>

        <div className="feedback-card">
          <h3>↑ Improvement areas</h3>
          <p>{feedback.improvement_areas}</p>
        </div>

        {feedback.key_moments && (
          <div className="feedback-card feedback-card-full">
            <h3>Key moments</h3>
            <p>{feedback.key_moments}</p>
          </div>
        )}
      </div>

      <div className="feedback-actions">
        <button className="btn-primary" onClick={onNewSession}>Start new session</button>
        <button className="btn-secondary" onClick={onHome}>Back home</button>
      </div>
    </div>
  );
}
