import { useState } from "react";
import "./App.css";
import { startSession } from "./api/client";
import AuthForm from "./components/AuthForm";
import FeedbackView from "./components/FeedbackView";
import PracticeSession, { SessionTypePicker } from "./components/PracticeSession";
import SessionHistory from "./components/SessionHistory";

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState("home"); // home | session | feedback | history
  const [session, setSession] = useState(null);
  const [feedback, setFeedback] = useState(null);

  if (!user) return <AuthForm onAuthed={setUser} />;

  async function handleStart(sessionType) {
    const started = await startSession(user.id, sessionType);
    setSession({
      id: started.id,
      session_type: started.session_type,
      messages: [{ role: "assistant", content: started.opening_message }],
    });
    setView("session");
  }

  function handleEnd(fb) {
    setFeedback({ ...fb, session_type: session?.session_type });
    setSession(null);
    setView("feedback");
  }

  function goHome() {
    setView("home");
    setFeedback(null);
    setSession(null);
  }

  return (
    <div className="layout">
      {view !== "session" && (
        <header className="header">
          <span className="header-logo">
            Converse<span>AI</span>
          </span>
          <div className="header-user">
            <span className="header-username">@{user.username}</span>
            {view !== "home" && (
              <button className="btn-ghost" style={{ padding: "0.35rem 0.7rem" }} onClick={goHome}>
                Home
              </button>
            )}
            <button
              className="btn-ghost"
              style={{ padding: "0.35rem 0.7rem" }}
              onClick={() => setUser(null)}
            >
              Sign out
            </button>
          </div>
        </header>
      )}

      {view === "home" && (
        <main className="main">
          <div className="home-greeting">
            <h2>Welcome back, {user.username} 👋</h2>
            <p>Goal: {user.goal.replace("_", " ")}</p>
          </div>

          <div className="home-section">
            <h3>Start a practice session</h3>
            <SessionTypePicker onStart={handleStart} />
          </div>

          <div className="home-section">
            <h3>Past sessions</h3>
            <SessionHistory userId={user.id} />
          </div>
        </main>
      )}

      {view === "session" && session && (
        <PracticeSession
          session={session}
          onMessages={(messages) => setSession({ ...session, messages })}
          onEnd={handleEnd}
        />
      )}

      {view === "feedback" && feedback && (
        <main className="main">
          <FeedbackView
            feedback={feedback}
            sessionType={feedback.session_type ?? "small_talk"}
            onHome={goHome}
            onNewSession={() => setView("home")}
          />
        </main>
      )}
    </div>
  );
}
