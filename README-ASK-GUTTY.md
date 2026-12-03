# Ask Gutty: setup

Ask Gutty is the chat assistant on the home page and the Gut Score page. It needs a small server,
because the Gemini API key must stay private (anything in browser code is public).

## Run it (3 steps)
1. Install Node.js 18 or newer from https://nodejs.org
2. In this folder, copy `.env.example` to a new file named `.env` and paste your key after `GEMINI_API_KEY=`
3. Run `node server/server.js` and open http://localhost:3000

No packages to install. To try the chat without a key, run `GUTTY_MOCK=1 node server/server.js` (Windows: `set GUTTY_MOCK=1` first).

## How the safety rules work
- `server/knowledge.md` is the reviewed material Gutty answers from. Edit it to change what Gutty knows.
- The rules in `server/server.js` (SYSTEM_PROMPT) limit Gutty to gut health and diet, require it to explain uncertainty, and tell it to send people to a doctor for red-flag or persistent symptoms.
- Off-topic questions get a fixed reply. The server returns that reply itself.
- Limits protect your credits: 20 questions per visitor per 10 minutes and 500 per day (change in `.env`).

## Personalised report (Part 2)
After the questionnaire, the dashboard calls `POST /api/gutty-report`. The server sends an anonymous summary of the answers to Gemini and returns a structured report (interpretation, focus areas, Indian foods, a sample day, habits, when to see a doctor). If the server or key is unavailable, the dashboard shows the built-in fixed suggestions instead. Limits: 5 reports per visitor per 10 minutes (`GUTTY_REPORTS_PER_10MIN`). Test mode (`GUTTY_MOCK=1`) returns a sample report.

## Before going public
- Add a short privacy notice: answers are sent to Google's Gemini API to write the report (check your region's rules, e.g. India's DPDP Act, on consent and data sharing).
- Create a NEW API key (the first one was shared in a chat) and set a spending limit in Google AI Studio.
- Host the whole folder on a service that runs Node (Render, Railway, a VPS). Plain static hosting cannot keep the key private.
- Have a doctor or dietitian review `server/knowledge.md` before launch.
