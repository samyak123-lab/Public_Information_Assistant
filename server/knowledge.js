// Lightweight keyword retriever over the markdown files in data/knowledge_base.
// Each file is split into chunks at "## " headings; questions are matched by keyword overlap.
import fs from "fs";
import path from "path";

const STOPWORDS = new Set(
  "the and for are how what can does with this that from have who when where which will your you need get was not any about into has its tell please explain should there they them than then also much many make".split(" ")
);

const SYNONYMS = {
  voter: ["voter", "epic", "election", "voting", "vote"],
  aadhar: ["aadhaar"],
  adhaar: ["aadhaar"],
  uidai: ["aadhaar"],
  rti: ["rti", "information", "right"],
  pan: ["pan", "permanent", "account"],
};

function tokenize(text) {
  const words = text.toLowerCase().match(/[a-z0-9]+/g) || [];
  const tokens = new Set(words.filter((w) => w.length > 2 && !STOPWORDS.has(w)));
  for (const w of [...tokens]) for (const extra of SYNONYMS[w] || []) tokens.add(extra);
  return tokens;
}

function overlap(a, b) {
  let n = 0;
  for (const t of a) if (b.has(t)) n++;
  return n;
}

export class KnowledgeBase {
  constructor(dir) {
    this.chunks = [];
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort()) {
      const text = fs.readFileSync(path.join(dir, file), "utf-8");
      const title = (text.match(/^#\s+(.+)/) || [])[1]?.trim() || file;
      for (let part of text.split(/\n(?=##\s)/)) {
        part = part.trim();
        if (!part) continue;
        const heading = (part.match(/^##\s+(.+)/) || [])[1]?.trim() || "Overview";
        this.chunks.push({
          source: title,
          heading,
          text: part,
          tokens: tokenize(`${title} ${heading} ${part}`),
          titleTokens: tokenize(`${title} ${heading}`),
        });
      }
    }
  }

  search(query, k = 3) {
    const q = tokenize(query);
    return this.chunks
      .map((c) => ({ c, score: overlap(q, c.tokens) + 2 * overlap(q, c.titleTokens) }))
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, k)
      .map((s) => s.c);
  }

  static formatContext(chunks) {
    return chunks.map((c) => `[Source: ${c.source} - ${c.heading}]\n${c.text}`).join("\n\n");
  }
}
