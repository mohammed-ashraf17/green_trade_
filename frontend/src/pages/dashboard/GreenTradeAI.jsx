import React, { useState, useRef, useEffect, useCallback } from "react";
import { botAPI } from "../../services/api";
import { useLang } from "../../context/LanguageContext";

const Ic = {
  bot:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:"100%",height:"100%"}}><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><circle cx="8" cy="16" r="1" fill="currentColor"/><circle cx="16" cy="16" r="1" fill="currentColor"/></svg>,
  send:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:"100%",height:"100%"}}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
  trash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:"100%",height:"100%"}}><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
  leaf:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:"100%",height:"100%"}}><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>,
};

const SUGGESTIONS = [
  "What are the best crops for this season?",
  "How can I improve my crop yield?",
  "What are current market prices for tomatoes?",
  "How do I handle pest control for cucumbers?",
  "What are the best practices for irrigation?",
  "How can I negotiate better prices with traders?",
];

function TypingDots() {
  return (
    <div style={{ display: "flex", gap: 5, alignItems: "center", padding: "4px 0" }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: 8, height: 8, borderRadius: "50%",
          background: "var(--accent)",
          animation: "dotBounce 1.2s ease-in-out infinite",
          animationDelay: `${i * 0.2}s`,
          opacity: 0.7,
        }} />
      ))}
      <style>{`
        @keyframes dotBounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

function Message({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div style={{
      display: "flex",
      justifyContent: isUser ? "flex-end" : "flex-start",
      marginBottom: 12,
    }}>
      {!isUser && (
        <div style={{
          width: 34, height: 34, borderRadius: "50%",
          background: "linear-gradient(135deg, var(--accent), var(--accent-dim))",
          display: "flex", alignItems: "center", justifyContent: "center",
          marginRight: 10, flexShrink: 0, color: "#fff", padding: 7,
        }}>
          {Ic.leaf}
        </div>
      )}
      <div style={{
        maxWidth: "72%",
        background: isUser ? "var(--accent)" : "var(--bg-input)",
        color: isUser ? "#fff" : "var(--text-1)",
        borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
        padding: "11px 16px",
        fontSize: 14,
        lineHeight: 1.65,
        whiteSpace: "pre-wrap",
        wordBreak: "break-word",
        boxShadow: isUser
          ? "0 2px 12px rgba(76,175,80,0.3)"
          : "0 2px 8px rgba(0,0,0,0.08)",
      }}>
        {msg.text}
        <div style={{ fontSize: 11, opacity: 0.6, marginTop: 4, textAlign: isUser ? "right" : "left" }}>
          {msg.time}
        </div>
      </div>
    </div>
  );
}

export default function GreenTradeAI() {
  const { isAr } = useLang();
  const [messages, setMessages] = useState([
    {
      role: "bot",
      text: isAr
        ? "أهلاً بك! أنا مساعد Green Trade الذكي. يمكنني مساعدتك في أسعار المحاصيل، نصائح الزراعة، وإدارة التجارة. كيف يمكنني مساعدتك؟"
        : "Hello! I'm your Green Trade AI assistant. I can help you with crop prices, farming tips, market insights, and trade management. How can I help you today?",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const send = useCallback(async (text) => {
    const q = (text || input).trim();
    if (!q || loading) return;
    setInput("");
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setMessages(p => [...p, { role: "user", text: q, time }]);
    setLoading(true);
    try {
      const { data } = await botAPI.ask(q);
      const reply = data.date?.reply || data.data?.reply || "Sorry, I could not understand. Please try again.";
      setMessages(p => [...p, {
        role: "bot",
        text: reply,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }]);
    } catch {
      setMessages(p => [...p, {
        role: "bot",
        text: "Connection error. Please check your internet and try again.",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }]);
    }
    setLoading(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  }, [input, loading]);

  const clearChat = () => {
    setMessages([{
      role: "bot",
      text: isAr
        ? "تم مسح المحادثة. كيف يمكنني مساعدتك؟"
        : "Chat cleared. How can I help you?",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }]);
  };

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      height: "calc(100vh - 64px)",
      maxWidth: 860,
      margin: "0 auto",
      padding: "0 16px 16px",
      gap: 0,
    }}>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "20px 0 16px",
        borderBottom: "1px solid var(--border)",
        marginBottom: 16,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 14,
            background: "linear-gradient(135deg, var(--accent), var(--accent-dim))",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", padding: 11,
            boxShadow: "0 4px 16px rgba(76,175,80,0.35)",
          }}>
            {Ic.leaf}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18, color: "var(--text-1)" }}>
              Green Trade AI
            </div>
            <div style={{ fontSize: 12, color: "var(--accent)", display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--accent)", display: "inline-block" }} />
              Online — Smart Agricultural Assistant
            </div>
          </div>
        </div>
        <button
          onClick={clearChat}
          title="Clear conversation"
          style={{
            display: "flex", alignItems: "center", gap: 7,
            background: "var(--bg-input)", border: "1px solid var(--border)",
            borderRadius: 10, padding: "8px 14px", cursor: "pointer",
            color: "var(--text-2)", fontSize: 13,
          }}
        >
          <span style={{ width: 15, height: 15 }}>{Ic.trash}</span>
          Clear
        </button>
      </div>

      {/* Messages */}
      <div style={{
        flex: 1,
        overflowY: "auto",
        padding: "4px 4px 8px",
      }}>
        {/* Suggestion chips - show only if just the welcome message */}
        {messages.length === 1 && (
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 10, fontWeight: 500 }}>
              Suggested questions:
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {SUGGESTIONS.map((s, i) => (
                <button key={i} onClick={() => send(s)}
                  style={{
                    background: "var(--bg-input)", border: "1px solid var(--border)",
                    borderRadius: 20, padding: "7px 14px", fontSize: 12,
                    color: "var(--text-2)", cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={e => { e.target.style.borderColor = "var(--accent)"; e.target.style.color = "var(--accent)"; }}
                  onMouseLeave={e => { e.target.style.borderColor = "var(--border)"; e.target.style.color = "var(--text-2)"; }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => <Message key={i} msg={msg} />)}
        {loading && (
          <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: 12 }}>
            <div style={{
              width: 34, height: 34, borderRadius: "50%",
              background: "linear-gradient(135deg, var(--accent), var(--accent-dim))",
              display: "flex", alignItems: "center", justifyContent: "center",
              marginRight: 10, flexShrink: 0, color: "#fff", padding: 7,
            }}>
              {Ic.leaf}
            </div>
            <div style={{
              background: "var(--bg-input)", borderRadius: "18px 18px 18px 4px",
              padding: "11px 16px", boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            }}>
              <TypingDots />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <div style={{
        display: "flex", gap: 10, alignItems: "flex-end",
        background: "var(--bg-panel)",
        border: "1px solid var(--border)",
        borderRadius: 16,
        padding: "10px 12px",
        boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
      }}>
        <textarea
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={isAr ? "اسأل عن المحاصيل، الأسعار، النصائح الزراعية..." : "Ask about crops, prices, farming tips... (Enter to send, Shift+Enter for new line)"}
          rows={1}
          style={{
            flex: 1,
            background: "transparent",
            border: "none",
            outline: "none",
            resize: "none",
            fontSize: 14,
            color: "var(--text-1)",
            lineHeight: 1.5,
            maxHeight: 120,
            overflowY: "auto",
            fontFamily: "inherit",
            padding: "4px 0",
          }}
          onInput={e => {
            e.target.style.height = "auto";
            e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
          }}
        />
        <button
          onClick={() => send()}
          disabled={!input.trim() || loading}
          style={{
            width: 40, height: 40, borderRadius: 12, flexShrink: 0,
            background: input.trim() && !loading
              ? "linear-gradient(135deg, var(--accent), var(--accent-dim))"
              : "var(--bg-input)",
            border: "none", cursor: input.trim() && !loading ? "pointer" : "not-allowed",
            color: input.trim() && !loading ? "#fff" : "var(--text-3)",
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 10,
            transition: "all 0.2s",
            boxShadow: input.trim() && !loading ? "0 2px 10px rgba(76,175,80,0.4)" : "none",
          }}
        >
          {Ic.send}
        </button>
      </div>
      <div style={{ textAlign: "center", fontSize: 11, color: "var(--text-3)", marginTop: 8 }}>
        Green Trade AI can make mistakes. Verify important agricultural decisions.
      </div>
    </div>
  );
}
