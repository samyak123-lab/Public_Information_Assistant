import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { config } from "./config.js";
import { KnowledgeBase } from "./knowledge.js";
import { PublicInfoChatbot } from "./chatbot.js";

const LANGUAGES = ["English", "Kannada", "Hindi", "Tamil", "Telugu", "Malayalam", "Marathi"];
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, "..", "client", "dist");

const kb = new KnowledgeBase(config.knowledgeDir);
let bot;
try {
  bot = new PublicInfoChatbot(config, kb);
} catch (e) {
  console.error("\n" + e.message + "\n");
  process.exit(1);
}

const app = express();
app.use(express.json());

app.post("/api/chat", async (req, res) => {
  const { sessionId = "default", message, level, language } = req.body || {};
  const lang = LANGUAGES.includes(language) ? language : "English";
  const lvl = level === "detailed" ? "detailed" : "simple";
  res.json(await bot.reply(sessionId, message, lvl, lang));
});

app.post("/api/reset", (req, res) => {
  bot.reset((req.body || {}).sessionId || "default");
  res.json({ status: "ok" });
});

app.get("/api/health", (req, res) => res.json({ status: "running", chunks: kb.chunks.length }));

app.use(express.static(clientDist));
app.get("*", (req, res) => {
  res.sendFile(path.join(clientDist, "index.html"));
});

app.listen(config.port, () =>
  console.log(`Server running on http://localhost:${config.port} (${kb.chunks.length} knowledge chunks loaded)`)
);
