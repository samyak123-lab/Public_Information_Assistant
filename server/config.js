import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

export const config = {
  apiKey: (process.env.GEMINI_API_KEY || "").trim(),
  model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  temperature: parseFloat(process.env.TEMPERATURE || "0.3"),
  topK: parseInt(process.env.TOP_K || "3", 10),
  port: parseInt(process.env.PORT || "5000", 10),
  maxInputChars: 1000,
  knowledgeDir: path.join(__dirname, "data", "knowledge_base"),
};
