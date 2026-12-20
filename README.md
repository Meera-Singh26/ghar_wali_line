# Ghar Wali Line

A voice line for parents of a student who lives far from home. When Meera is busy, Mummy or Papa open a link, pick a topic and talk (Hinglish / हिन्दी / English). The agent talks back in first person in Meera's warm tone, keeps the conversation going with follow-up questions, and when the call ends Meera gets a callback card with a one-tap WhatsApp reply.

**Honesty rule:** the greeting says once, "Main Meera ki taraf se baat kar rahi hoon, wo abhi busy hai". After that the agent speaks as a daughter would, but if a parent sincerely asks "are you Meera / an AI?", it answers truthfully. It never invents facts, and never promises money, dates or medical advice. Reason: parents act on what they hear (health, money), so they must not be misled about who is talking.

## Run
```
npm install
cp .env.example .env      # add GEMINI_API_KEY (aistudio.google.com/apikey) and DASHBOARD_PIN
npm start                 # open http://localhost:3000 in Chrome
npm test                  # 5 tests
```
Dashboard: `/dashboard.html` (PIN). Terminal prints `LLM: Gemini` when the key works. Deploy: push to GitHub, Render > New Web Service, or use `render.yaml`.

## Your to-do before the video
- `config/meera-context.json`: edit facts and parent phone numbers (digits with country code, for wa.me).
- Voice (free, honest hybrid): record 3 greeting clips in your own voice, saying exactly the Hinglish greeting, and save as `public/voice/greeting-mummy.mp3`, `greeting-papa.mp3`, `greeting-other.mp3`. If a clip exists it plays first (Hinglish only), the rest is browser voice. No clip: browser voice for everything. Free voice cloning of every reply is not reliable, so it is not done.

## Architecture
`routes/api.js` (validation, rate limit, PIN) > `services/agent.js` (call flow) > `safety.js` (runs BEFORE the LLM) > `llm.js` (Gemini REST) or `fallback.js` > `repo/callRepo.js` (atomic JSON store behind a repo interface). `topics.js` holds 13 topics, each with an opening question and a behaviour rule. `prompts.js` builds the system prompt from topic + `meera-context.json`.
- Server decides when a call ends (parent says goodbye, or 14 turns). The model is told never to say goodbye.
- Gemini `contents` must start with a user turn: `llm.toContents` handles it.
- Chrome returns Devanagari for hi-IN: safety, goodbye and fallback rules all match Devanagari too.
- Extra topics I added: Travel/safety (parents worry when she moves around), Good news (parents also call to celebrate).

## Trade-offs and what I did not build
Chrome-only Web Speech (free, but weak in noise). JSON file store (resets on Render free tier). No WhatsApp or phone-call entry, no real voice clone, no auth per parent. The card is created when the call ends or on an emergency; summary is not refreshed after an emergency card is saved.
**For 1,000 users:** streaming STT (Deepgram/Sarvam), Postgres, job queue for LLM calls, per-parent auth and rate limits, Redis sessions, phone/WhatsApp entry.

## 5 moments it goes wrong, and what the code does
1. **Noisy phone, wrong transcript:** 4 s silence window, typed box, "Phir se suno" button; parent text is never trusted for safety alone, keywords cover Roman + Devanagari.
2. **Emergency words:** safety layer replies with 112 / Tele-MANAS 14416 before the LLM, red banner, card forced URGENT.
3. **Gemini fails or quota hit:** rotating fallback replies (never the same line twice), card marked "fallback used".
4. **Parent asks for money / dates / diagnosis:** prompt forbids commitments; card flags "call today".
5. **Parent asks "are you Meera?":** prompt requires a truthful answer.

## 5-minute demo script
0:00 show the page. 0:30 Mummy picks Hinglish + Food, talks 4 turns. 2:00 switch topic to Health, say "seene mein dard", show red 112 banner. 3:00 tap "Meera ko call karwao". 3:30 open dashboard: urgent card first, summary, open questions, WhatsApp reply. 4:30 say what broke and what you would build next.

## Failure log (fill after parents test)
| What happened | When | Cause | Fix / not fixed |
|---|---|---|---|
| | | | |

Parent's reaction (their words): 
