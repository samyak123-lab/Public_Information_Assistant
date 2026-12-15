import { useEffect, useRef, useState } from "react";

const LANGUAGES = ["English", "Kannada", "Hindi", "Tamil", "Telugu", "Malayalam", "Marathi"];
const SUGGESTIONS = [
  { title: "Apply for PAN", text: "How do I apply for a PAN card?", icon: "card" },
  { title: "Update Aadhaar", text: "What documents are needed to update Aadhaar?", icon: "id" },
  { title: "Voter registration", text: "How can I register as a voter?", icon: "vote" },
  { title: "File an RTI", text: "What is RTI and how do I file one?", icon: "rti" },
];
const WELCOME = {
  role: "bot",
  text:
    "Hello! I can explain public services in simple words: eligibility, documents, steps and fees.\n\nTry one of the questions below.",
};

const newSessionId = () => crypto.randomUUID();

function Icon({ name, size = 20 }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  const icons = {
    card: <><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 9h4M7 13h6M16 14h1"/></>,
    id: <><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="10" r="2"/><path d="M6 16c.5-2 4.5-2 5 0M14 9h4M14 13h4"/></>,
    vote: <><path d="M6 9l6-5 6 5"/><path d="M5 10h14l-1 10H6L5 10z"/><path d="M9 14l2 2 4-4"/></>,
    rti: <><path d="M5 3h11l3 3v15H5z"/><path d="M16 3v4h4M8 12h8M8 16h5"/></>,
    send: <><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
  };
  return <svg {...common}>{icons[name]}</svg>;
}

// ---- tiny markdown renderer (bold, bullets, numbered lists) -> React elements ----
function inline(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <b key={i}>{part.slice(2, -2)}</b> : part
  );
}

function Markdown({ text }) {
  const blocks = [];
  let list = null;
  const flush = () => {
    if (list) {
      const Tag = list.type;
      blocks.push(<Tag key={blocks.length}>{list.items}</Tag>);
      list = null;
    }
  };
  text.split("\n").forEach((raw, idx) => {
    const line = raw.trim();
    let m;
    if ((m = line.match(/^[*-]\s+(.*)/))) {
      if (!list || list.type !== "ul") { flush(); list = { type: "ul", items: [] }; }
      list.items.push(<li key={idx}>{inline(m[1])}</li>);
    } else if ((m = line.match(/^\d+\.\s+(.*)/))) {
      if (!list || list.type !== "ol") { flush(); list = { type: "ol", items: [] }; }
      list.items.push(<li key={idx}>{inline(m[1])}</li>);
    } else if (line === "") {
      flush();
    } else {
      flush();
      blocks.push(<p key={blocks.length}>{inline(line)}</p>);
    }
  });
  flush();
  return <>{blocks}</>;
}

export default function App() {
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [level, setLevel] = useState("simple");
  const [language, setLanguage] = useState("English");
  const [sessionId, setSessionId] = useState(newSessionId);
  const messagesRef = useRef(null);

  useEffect(() => {
    const pane = messagesRef.current;
    if (pane) pane.scrollTo({ top: pane.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function ask(text) {
    const question = text.trim();
    if (!question || loading) return;
    setMessages((m) => [...m, { role: "user", text: question }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: question, level, language }),
      });
      if (!res.ok) throw new Error(`Chat request failed with status ${res.status}`);
      const data = await res.json();
      setMessages((m) => [...m, { role: "bot", text: data.reply, sources: data.sources }]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "bot", text: "Network error. Please check that the server is running on port 5000." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function newChat() {
    try {
      await fetch("/api/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
    } catch { /* ignore */ }
    setSessionId(newSessionId());
    setMessages([WELCOME]);
  }

  return (
    <main className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <span></span><span></span><span></span>
          </div>
          <div>
            <h1>Public Information Assistant</h1>
            <p><span className="status-dot"></span>Government services made simple</p>
          </div>
        </div>
        <button className="reset" onClick={newChat} title="Start a new conversation">
          <Icon name="plus" size={17} />
          <span>New chat</span>
        </button>
      </header>

      <section className="controls" aria-label="Response settings">
        <label>
          Explain
          <select aria-label="Explanation detail" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="simple">Simply</option>
            <option value="detailed">In detail</option>
          </select>
        </label>
        <label>
          Language
          <select aria-label="Response language" value={language} onChange={(e) => setLanguage(e.target.value)}>
            {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
      </section>

      <section className="messages" aria-live="polite" ref={messagesRef}>
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            {m.role === "bot" && (
              <div className="avatar" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.7-3 8.1-7 10-4-1.9-7-5.3-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>
              </div>
            )}
            <div className="bubble">
              <Markdown text={m.text} />
              {m.sources?.length > 0 && <div className="src"><span>Sources</span>{m.sources.join(", ")}</div>}
            </div>
          </div>
        ))}
        {loading && (
          <div className="msg bot">
            <div className="avatar" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.7-3 8.1-7 10-4-1.9-7-5.3-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>
            </div>
            <div className="bubble typing"><span></span><span></span><span></span></div>
          </div>
        )}
      </section>

      {messages.length === 1 && (
        <section className="chips">
          <p>Popular questions</p>
          <div className="chip-grid">
            {SUGGESTIONS.map((s) => (
              <button key={s.text} onClick={() => ask(s.text)}>
                <span className="chip-icon"><Icon name={s.icon} size={19} /></span>
                <span><strong>{s.title}</strong><small>{s.text}</small></span>
              </button>
            ))}
          </div>
        </section>
      )}

      <form onSubmit={(e) => { e.preventDefault(); ask(input); }}>
        <div className="composer">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask(input);
              }
            }}
            maxLength={1000}
            rows={1}
            placeholder="Ask about a public service..."
            aria-label="Your question"
          />
          <button type="submit" className="send" disabled={loading || !input.trim()} aria-label="Send question">
            <Icon name="send" size={19} />
          </button>
        </div>
      </form>
      <p className="note">
        General information only. Always verify on the official government website.
        Never share Aadhaar, PAN, OTP or bank details here.
      </p>
    </main>
  );
}
