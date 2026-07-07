import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { endSession, sendMessage } from "../api/client";
import { useVoice } from "../hooks/useVoice";

const RobotScene = lazy(() => import("../three/RobotScene"));

const SESSION_TYPES = [
  { value: "small_talk", label: "Small talk",  icon: "💬", desc: "Practice casual conversation and social skills" },
  { value: "interview",  label: "Interview",   icon: "🎯", desc: "Prepare for job interviews with mock Q&A" },
  { value: "academic",   label: "Academic",    icon: "🎓", desc: "Practice defending ideas and academic discourse" },
  { value: "debate",     label: "Debate",      icon: "⚔️", desc: "Sharpen your argumentation and rhetoric" },
];

export function SessionTypePicker({ onStart }) {
  const [selected, setSelected] = useState(SESSION_TYPES[0].value);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);

  async function handleStart() {
    setLoading(true);
    setError(null);
    try { await onStart(selected); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return (
    <div>
      <div className="session-cards">
        {SESSION_TYPES.map((t) => (
          <button
            key={t.value}
            className={`session-card${selected === t.value ? " selected" : ""}`}
            onClick={() => setSelected(t.value)}
          >
            <div className="session-card-icon">{t.icon}</div>
            <div className="session-card-title">{t.label}</div>
            <div className="session-card-desc">{t.desc}</div>
          </button>
        ))}
      </div>
      <button className="btn-primary" style={{ width: "100%" }} onClick={handleStart} disabled={loading}>
        {loading ? "Starting session…" : "Start practice session"}
      </button>
      {error && <p className="error-msg" style={{ marginTop: "0.5rem" }}>{error}</p>}
    </div>
  );
}

export default function PracticeSession({ session, onMessages, onEnd }) {
  const [input, setInput]         = useState("");
  const [sending, setSending]     = useState(false);
  const [ending, setEnding]       = useState(false);
  const [error, setError]         = useState(null);
  const [voiceMode, setVoiceMode] = useState(false);

  const bottomRef   = useRef(null);
  const textareaRef = useRef(null);
  const voice       = useVoice();

  // Derive robot state
  const robotState = voice.speaking
    ? "speaking"
    : voice.listening
    ? "listening"
    : sending
    ? "thinking"
    : "idle";

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session.messages, sending]);

  // Voice mode: speak last AI message then listen
  useEffect(() => {
    if (!voiceMode) {
      voice.stopSpeaking();
      voice.stopListening();
      return;
    }
    const last = session.messages.at(-1);
    if (last?.role === "assistant") {
      voice.speak(last.content, () => startVoiceTurn());
    } else {
      startVoiceTurn();
    }
  }, [voiceMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // After each new AI message in voice mode, speak it
  const prevLenRef = useRef(session.messages.length);
  useEffect(() => {
    const prev = prevLenRef.current;
    const curr = session.messages.length;
    prevLenRef.current = curr;
    if (!voiceMode || curr <= prev) return;
    const last = session.messages.at(-1);
    if (last?.role === "assistant" && !sending) {
      voice.speak(last.content, () => startVoiceTurn());
    }
  }, [session.messages]); // eslint-disable-line react-hooks/exhaustive-deps

  function startVoiceTurn() {
    voice.startListening(async (transcript) => {
      await submitMessage(transcript);
    });
  }

  async function submitMessage(text) {
    if (!text.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const { reply } = await sendMessage(session.id, text);
      onMessages([
        ...session.messages,
        { role: "user", content: text },
        { role: "assistant", content: reply },
      ]);
    } catch (err) {
      setError(err.message);
      if (voiceMode) startVoiceTurn();
    } finally {
      setSending(false);
    }
  }

  async function handleTextSend(e) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    await submitMessage(text);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleTextSend(); }
  }

  async function handleEnd() {
    voice.stopSpeaking();
    voice.stopListening();
    setEnding(true);
    setError(null);
    try { onEnd(await endSession(session.id)); }
    catch (err) { setError(err.message); setEnding(false); }
  }

  const typeInfo = SESSION_TYPES.find((t) => t.value === session.session_type);

  return (
    <div className="chat-wrap">

      {/* ── Header ── */}
      <div className="chat-header">
        <span className={`badge badge-${session.session_type}`}>
          {typeInfo?.icon} {typeInfo?.label ?? session.session_type}
        </span>
        <div style={{ marginLeft: "auto", display: "flex", gap: "0.5rem", alignItems: "center" }}>
          {!voice.isSupported && (
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
              Voice needs Chrome/Edge
            </span>
          )}
          <button
            className={voiceMode ? "btn-primary" : "btn-secondary"}
            style={{ padding: "0.35rem 0.8rem", fontSize: "0.82rem" }}
            onClick={() => setVoiceMode((v) => !v)}
            disabled={!voice.isSupported}
          >
            {voiceMode ? "🎙 Voice on" : "🎙 Voice off"}
          </button>
        </div>
      </div>

      {/* ── Three.js robot stage ── */}
      <div className="robot-stage">
        <Suspense fallback={<div style={{ width: "100%", height: "100%", background: "#090912" }} />}>
          <RobotScene state={robotState} />
        </Suspense>
        <div className="robot-status-overlay">
          {voiceMode && (
            <>
              <div className="voice-state-label">
                {voice.speaking && "Speaking…"}
                {voice.listening && !voice.speaking && "Listening — speak now"}
                {sending && !voice.listening && !voice.speaking && "Thinking…"}
                {!voice.speaking && !voice.listening && !sending && "Ready"}
              </div>
              {voice.liveText && (
                <div className="voice-live-text">"{voice.liveText}"</div>
              )}
              <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center" }}>
                <button
                  className="btn-secondary"
                  style={{ fontSize: "0.78rem", padding: "0.3rem 0.7rem" }}
                  onClick={() => voice.listening ? voice.stopListening() : (!sending && startVoiceTurn())}
                  disabled={sending || voice.speaking}
                >
                  {voice.listening ? "⏹ Stop" : "🎙 Speak"}
                </button>
                <button
                  className="btn-secondary"
                  style={{ fontSize: "0.78rem", padding: "0.3rem 0.7rem" }}
                  onClick={() => { voice.stopSpeaking(); if (!sending) startVoiceTurn(); }}
                  disabled={!voice.speaking}
                >
                  ⏭ Skip
                </button>
              </div>
            </>
          )}
          {!voiceMode && (
            <div className="voice-state-label">
              {sending ? "Thinking…" : "Ready"}
            </div>
          )}
        </div>
      </div>

      {/* ── Chat transcript ── */}
      <div className="chat-messages">
        {session.messages.map((m, i) => (
          <div key={i} className={`message ${m.role}`}>
            <div className="message-label">{m.role === "assistant" ? "AI" : "You"}</div>
            <div className="message-bubble">{m.content}</div>
          </div>
        ))}
        {sending && !voiceMode && (
          <div className="chat-typing"><span /><span /><span /></div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* ── Text input (hidden in voice mode) ── */}
      {!voiceMode && (
        <div className="chat-input-area">
          <div className="chat-input-row">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = e.target.scrollHeight + "px";
              }}
              onKeyDown={handleKeyDown}
              placeholder="Type your reply… (Enter to send)"
              rows={1}
              disabled={sending}
            />
            <button className="btn-primary" onClick={handleTextSend} disabled={sending || !input.trim()}>
              Send
            </button>
          </div>
        </div>
      )}

      {/* ── End session footer ── */}
      <div className="chat-footer">
        {error && <p className="error-msg" style={{ marginBottom: "0.5rem" }}>{error}</p>}
        <button
          className="btn-secondary"
          style={{ width: "100%" }}
          onClick={handleEnd}
          disabled={ending || sending}
        >
          {ending ? "Generating feedback…" : "End session & get feedback"}
        </button>
      </div>

    </div>
  );
}
