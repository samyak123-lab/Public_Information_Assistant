# AI Public Information Assistant (USN 4SU24CS082) - MERN (no MongoDB)

Express + React + Node chatbot using the Gemini API. It converts complex public-service
information (Aadhaar, PAN, Voter ID, RTI) into simple Q&A. No database: the knowledge base
is plain markdown files.

## Structure
```
public-info-assistant-mern/
├── server/                  (Express + Node)
│   ├── .env                 <- PASTE YOUR GEMINI_API_KEY HERE
│   ├── server.js            routes: /api/chat, /api/reset, /api/health
│   ├── chatbot.js           Gemini integration + sessions
│   ├── knowledge.js         keyword retriever (RAG)
│   ├── prompts.js           system prompt
│   ├── config.js
│   ├── data/knowledge_base/ aadhaar.md, pan_card.md, voter_id.md, rti.md
│   └── tests/runTests.js    10 test cases -> tests/results.md
└── client/                  (React + Vite)
    ├── index.html
    ├── vite.config.js       proxies /api to port 5000
    └── src/{main.jsx, App.jsx, App.css}
```

## Run (needs Node.js 18+)
Terminal 1 - backend:
```
cd server
npm install
npm start
```
Terminal 2 - frontend:
```
cd client
npm install
npm run dev
```
Open http://localhost:5173

Tests: `cd server && npm test`

## PEAS (for the report)
| Element | Description |
|---|---|
| Performance | Correct, relevant, easy answers; no invented facts; safe handling of sensitive data |
| Environment | Web chat with citizens/students; markdown knowledge base; Gemini API |
| Actuators | Chat replies (simplified explanation, steps, document lists), source labels, warnings |
| Sensors | User question, explanation level, language, chat history, retrieved knowledge chunks |

Workflow: question -> keyword retrieval -> prompt (system prompt + reference + level + language)
-> Gemini -> simplified answer + sources shown in UI.

Add services by dropping a `.md` file in `server/data/knowledge_base/` (`# Title`, `## Sections`)
and restarting the server. Samples are simplified; verify facts on official sites.
