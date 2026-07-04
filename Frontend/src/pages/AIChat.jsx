// AI Advisor page — FinPilot AI (Phase 6)
//
// A WhatsApp-style chat interface for the AI financial advisor. All API
// communication goes through aiService.js (never Axios directly). Features:
// compact chat bubbles with timestamps and tails, a typing indicator,
// error alert, clickable suggestion chips, and auto-scroll to the newest
// message.

import { useState, useEffect, useRef } from "react";
import { askAI } from "../services/aiService";

// Clickable starter questions.
const SUGGESTIONS = [
  "How can I save more money?",
  "Analyze my expenses",
  "Give me budgeting tips",
  "How am I doing this month?",
  "Can I afford a laptop?",
  "Summarize my finances",
];

// Current time as a short "h:mm AM/PM" label for each message.
function nowTime() {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function AIChat() {
  // --- State ---
  const [messages, setMessages] = useState([]); // [{ role, text, time }]
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Ref to the bottom of the chat, used for auto-scroll.
  const bottomRef = useRef(null);

  // Auto-scroll to the newest message whenever messages/loading change.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // --- Send a question to the AI ---
  const send = async (text) => {
    const q = (text ?? question).trim();
    if (!q || loading) return;

    setError("");
    // Show the user's message immediately.
    setMessages((prev) => [...prev, { role: "user", text: q, time: nowTime() }]);
    setQuestion(""); // clear the textbox
    setLoading(true);

    try {
      const data = await askAI(q);
      // Append the AI's answer.
      setMessages((prev) => [...prev, { role: "ai", text: data.answer, time: nowTime() }]);
    } catch (err) {
      setError(err.response?.data?.detail || "The AI advisor is unavailable right now.");
    } finally {
      setLoading(false);
    }
  };

  // Submit handler for the form.
  const handleSubmit = (e) => {
    e.preventDefault();
    send();
  };

  return (
    <div className="ai">
      {/* Scoped styles keep other files untouched. */}
      <style>{`
        .ai { max-width: 860px; margin: 0 auto; display: flex; flex-direction: column;
          gap: 12px; height: calc(100vh - 90px); }
        .ai-head h1 { font-size: 1.55rem; font-weight: 800; letter-spacing: -0.01em;
          display: flex; align-items: center; gap: 10px; line-height: 1.2; }
        .ai-logo { display: inline-flex; align-items: center; justify-content: center;
          width: 34px; height: 34px; background: #ecfdf5; border-radius: 9px; }
        .ai-head p { color: #6b7280; font-size: 0.9rem; margin-top: 2px; }

        .ai-error { background: rgba(239,68,68,0.08); color: #ef4444;
          border: 1px solid rgba(239,68,68,0.25); border-radius: 12px; padding: 11px 14px; font-size: 0.88rem; }

        /* Clean chat surface — neutral light grey */
        .ai-chat { flex: 1; min-height: 420px; overflow-y: auto;
          background: #f4f6f8;
          border: 1px solid #e5e7eb; border-radius: 16px; padding: 20px 18px;
          box-shadow: inset 0 0 20px rgba(17,24,39,0.02);
          display: flex; flex-direction: column; gap: 4px; }
        .ai-chat::-webkit-scrollbar { width: 8px; }
        .ai-chat::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 999px; }

        .ai-empty { margin: auto; text-align: center; color: #6b7280; }
        .ai-empty .big { font-size: 2.2rem; margin-bottom: 10px; }

        /* Bubbles hug their content; timestamp sits inline at bottom-right */
        .bubble { position: relative; width: fit-content; max-width: 72%;
          padding: 7px 10px 7px 12px; margin-bottom: 6px;
          font-size: 0.9rem; line-height: 1.45; white-space: pre-wrap; word-break: break-word;
          border-radius: 10px; box-shadow: 0 1px 2px rgba(16,185,129,0.12); }

        /* Outgoing (user) — emerald gradient, RIGHT side */
        .bubble.user { align-self: flex-end;
          background: linear-gradient(135deg,#10b981,#059669); color: #ffffff;
          border-top-right-radius: 2px; }
        /* Incoming (AI) — white, LEFT side */
        .bubble.ai { align-self: flex-start; background: #ffffff; color: #111827;
          border: 1px solid #e5e7eb; border-top-left-radius: 2px; }

        /* Little tail on each bubble */
        .bubble.user::after { content: ""; position: absolute; top: 0; right: -7px;
          border: 7px solid transparent; border-top-color: #10b981; border-right: 0; }
        .bubble.ai::after { content: ""; position: absolute; top: 0; left: -7px;
          border: 7px solid transparent; border-top-color: #ffffff; border-left: 0; }

        .bubble .time { float: right; margin: 6px 0 -2px 10px; font-size: 0.66rem; }
        .bubble.user .time { color: rgba(255,255,255,0.75); }
        .bubble.ai .time { color: rgba(17,24,39,0.4); }
        .bubble.user .tick { color: #d1fae5; font-weight: 700; margin-left: 2px; }

        /* AI typing indicator (incoming style) */
        .ai-thinking { align-self: flex-start; background: #ffffff; color: #6b7280;
          border-radius: 10px; border-top-left-radius: 2px; padding: 9px 14px; margin-bottom: 6px;
          box-shadow: 0 1px 1px rgba(17,24,39,0.08);
          display: flex; align-items: center; gap: 8px; font-size: 0.84rem; }
        .ai-thinking .dots { display: inline-flex; gap: 3px; }
        .ai-thinking .dots span { width: 6px; height: 6px; border-radius: 50%; background: #10b981;
          animation: aiBlink 1.2s infinite ease-in-out; }
        .ai-thinking .dots span:nth-child(2) { animation-delay: 0.2s; }
        .ai-thinking .dots span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes aiBlink { 0%, 80%, 100% { opacity: 0.25; } 40% { opacity: 1; } }

        /* Suggestion chips */
        .ai-chips { display: flex; flex-wrap: wrap; gap: 8px; }
        .ai-chip { padding: 8px 14px; border: 1px solid #e5e7eb; border-radius: 999px;
          background: #fff; color: #059669; font-size: 0.82rem; font-weight: 600; cursor: pointer;
          transition: all 0.18s ease; }
        .ai-chip:hover:not(:disabled) { border-color: #10b981; background: #ecfdf5; transform: translateY(-1px); }
        .ai-chip:disabled { opacity: 0.55; cursor: not-allowed; }

        /* Input bar */
        .ai-form { display: flex; gap: 10px; align-items: center;
          background: #fff; border: 1px solid #e5e7eb; border-radius: 999px;
          padding: 6px 6px 6px 18px; box-shadow: 0 4px 14px rgba(17,24,39,0.05);
          transition: border-color 0.2s ease, box-shadow 0.2s ease; }
        .ai-form:focus-within { border-color: #10b981; box-shadow: 0 0 0 4px rgba(16,185,129,0.12); }
        .ai-input { flex: 1; border: none; outline: none; background: transparent;
          font-family: inherit; font-size: 0.95rem; color: #111827; }
        .ai-send { padding: 11px 24px; border: none; border-radius: 999px;
          background: linear-gradient(135deg,#10b981,#059669); color: #fff; font-family: inherit;
          font-weight: 600; cursor: pointer; transition: transform 0.2s ease, filter 0.2s ease, opacity 0.2s ease; }
        .ai-send:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.05); }
        .ai-send:disabled { opacity: 0.5; cursor: not-allowed; }

        @media (max-width: 600px) { .bubble { max-width: 85%; } }
      `}</style>

      {/* Header */}
      <div className="ai-head">
        <h1>
          <span className="ai-logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none"
                 xmlns="http://www.w3.org/2000/svg">
              <path d="M2 12l19-9-9 19-2-8-8-2z" fill="#10B981" />
            </svg>
          </span>
          FinPilot AI Assistant
        </h1>
        <p>Ask anything about your finances.</p>
      </div>

      {/* Error alert */}
      {error && <div className="ai-error">{error}</div>}

      {/* Chat area (scrollable) */}
      <div className="ai-chat">
        {messages.length === 0 && !loading ? (
          <div className="ai-empty">
            <div className="big">🤖</div>
            <p>Ask FinPilot AI anything about your finances.</p>
          </div>
        ) : (
          messages.map((m, i) => (
            <div className={`bubble ${m.role}`} key={i}>
              {m.text}
              <span className="time">
                {m.time}
                {m.role === "user" && <span className="tick">✓✓</span>}
              </span>
            </div>
          ))
        )}

        {/* Animated typing indicator */}
        {loading && (
          <div className="ai-thinking">
            <span className="dots"><span></span><span></span><span></span></span>
            typing…
          </div>
        )}

        {/* Auto-scroll anchor */}
        <div ref={bottomRef} />
      </div>

      {/* Suggested question chips */}
      <div className="ai-chips">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            className="ai-chip"
            onClick={() => send(s)}   // fills + sends automatically
            disabled={loading}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input form */}
      <form className="ai-form" onSubmit={handleSubmit}>
        <input
          className="ai-input"
          type="text"
          placeholder="Type a message..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={loading}
        />
        <button type="submit" className="ai-send" disabled={loading || !question.trim()}>
          {loading ? "Sending..." : "Send"}
        </button>
      </form>
    </div>
  );
}

export default AIChat;
