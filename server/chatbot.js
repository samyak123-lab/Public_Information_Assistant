// Gemini-powered chatbot logic (the AI agent's reasoning component).
import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT, buildUserPrompt } from "./prompts.js";
import { KnowledgeBase } from "./knowledge.js";

const FALLBACK =
  "Sorry, I couldn't get an answer right now. Please try again in a moment.";

export class PublicInfoChatbot {
  constructor(config, kb) {
    if (!config.apiKey || config.apiKey.includes("PASTE_YOUR")) {
      throw new Error(
        "GEMINI_API_KEY is missing. Open server/.env and paste your key after GEMINI_API_KEY="
      );
    }
    this.config = config;
    this.kb = kb;
    this.ai = new GoogleGenAI({ apiKey: config.apiKey });
    this.sessions = new Map(); // sessionId -> { chat, lastChunks }
  }

  getSession(sid) {
    if (!this.sessions.has(sid)) {
      const chat = this.ai.chats.create({
        model: this.config.model,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: this.config.temperature,
        },
      });
      this.sessions.set(sid, { chat, lastChunks: [] });
    }
    return this.sessions.get(sid);
  }

  reset(sid) {
    this.sessions.delete(sid);
  }

  async reply(sid, message, level = "simple", language = "English") {
    message = String(message || "").trim().slice(0, this.config.maxInputChars);
    if (!message) return { reply: "Please type a question.", sources: [] };

    const session = this.getSession(sid);

    // Perception + retrieval
    let chunks = this.kb.search(message, this.config.topK);
    if (chunks.length === 0) chunks = session.lastChunks; // follow-up: reuse last topic
    else session.lastChunks = chunks;

    const prompt = buildUserPrompt(message, KnowledgeBase.formatContext(chunks), level, language);

    let text;
    try {
      const response = await session.chat.sendMessage({ message: prompt });
      text = (response.text || "").trim() || FALLBACK;
    } catch (err) {
      console.error("Gemini call failed:", err.message);
      text = chunks.length
        ? chunks
            .map((chunk) => {
              const heading = chunk.heading && chunk.heading !== "Overview" ? `**${chunk.heading}**` : "";
              const body = chunk.text
                .replace(/^#{1,2}\s+.+$/gm, "")
                .trim();
              return `${heading}\n${body}`.trim();
            })
            .join("\n\n")
        : FALLBACK;
    }
    const sources = [...new Set(chunks.map((c) => c.source))].sort();
    return { reply: text, sources };
  }
}
