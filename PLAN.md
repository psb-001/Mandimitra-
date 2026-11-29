# PLAN — Mandi Mitra build phases

Total build window: **3 hours**. Phase 0 is done **before** the hackathon. Each phase ends with a ✅ check — don't start the next phase until it passes.

---

## Phase 0 — Prep (before hackathon, ~1–2 h)
- [ ] Accounts: Convex, Cloudflare, ElevenLabs, data.gov.in (API key), GitHub repo
- [ ] Download Agmarknet prices (onion, tomato, soybean · Nashik/Pune · last 7 days) → `data/agmarknet_seed.json`
- [ ] Build `data/mandis.json`: ~10 mandis (Lasalgaon, Pimpalgaon, Nashik, Niphad, Pune, Ahmednagar, …) with lat/lng, commission %, labour ₹/qtl
- [ ] Check ElevenLabs agent language list for **Marathi**; pick a voice (fallback Hindi)
- [ ] Scaffold & deploy hello-world: `npm create vite@latest mandi-mitra -- --template react-ts`, `npx convex dev`, push to Cloudflare Pages
- [ ] Install deps: `@cloudflare/kumo @phosphor-icons/react convex @convex-dev/auth react-router-dom react-i18next i18next react-leaflet leaflet @elevenlabs/react vite-plugin-pwa`
- [ ] Draft i18n keys (en/hi/mr) for all wireframe labels
- [ ] **Design direction** — load `frontend-design` + `ui-ux-pro-max`, then `impeccable` → write `DESIGN.md` (palette, type scale incl. Devanagari font, radius, spacing, Kumo theme overrides)
- [ ] Set up **Kombai** in the IDE: point it at the repo, stack = React + Vite + TS + Kumo + i18next, give it `AGENTS.md`, `PRD.md`, `DESIGN.md` and the Paper wireframes
- ✅ Blank app live on Cloudflare URL, connected to Convex dev (verify with Convex MCP `status` + `tables`)

## Phase 1 — Data & core logic (0:00 – 0:30)
- [ ] `convex/schema.ts` with all tables + indexes (PRD §6)
- [ ] `convex/seed.ts` internal mutation loading mandis + prices + demo FPO + 4 demo farmers + 1 open lot
- [ ] `lib/netPrice.ts` + `lib/distance.ts` (pure, tested); `mandis.rank` query using them
- ✅ Convex MCP `run mandis:rank {crop:"onion", qty:20, …}` returns sorted top 3 with totals

## Phase 2 — Auth & farmer core (0:30 – 1:15)
- [ ] Convex Auth password provider; `users` profile with role, village, lang, consent
- [ ] Screens M0 Language → M1 Login → M2 Register (role routing)
- [ ] M3 Home (My Produce list) + M6 Add Produce
- [ ] M4 Best Mandi: ranked cards + Leaflet map + source/date disclaimer
- [ ] i18n wired for every string; language switch persists
- [ ] Screens generated with **Kombai** from wireframes M0–M6; review with `mobile-responsiveness` + `baseline-ui`
- ✅ New farmer can register in Marathi, add onion 20 qtl, see ranked mandis on a map (typed flow, no voice)

## Phase 3 — Lots & FPO dashboard (1:15 – 2:00)
- [ ] M8 Nearby lots + Join sheet (`lots.join` updates filledQty)
- [ ] M5 My Lot: status tracker, truck card with `tel:` Call driver, payment status
- [ ] D0 FPO login, D1 Overview (KPIs + live lots table), D2 Create lot, D3 Lot detail (buyer offer + Assign truck), D5 Payments (mark paid with UPI ref)
- [ ] D4 Farmers list (if time)
- [ ] Kombai builds D0–D5 from wireframes; review with `ui-ux-pro-max` (dashboard/table/chart rules) + `baseline-ui`
- ✅ Two screens side by side: farmer joins → FPO table updates live → FPO assigns truck & marks paid → farmer screen updates live

## Phase 4 — ElevenLabs voice agent ⭐ (2:00 – 2:35)
- [ ] `convex/http.ts`: `POST /best-mandi` → calls rank logic, returns short speakable JSON
- [ ] Create agent (dashboard or ElevenLabs MCP `create_agent` — only with user OK): persona prompt, language, voice, webhook tool `best_mandi` → Convex site URL
- [ ] M7 Voice screen: `useConversation` → startSession({agentId, overrides: {language}}), status states (Listening / Thinking / Speaking), transcript bubbles, "View on map"
- [ ] Mic button on M3 opens M7; results also render as cards
- [ ] Test with ElevenLabs MCP `simulate_conversation` (costs credits — ask first) and live mic
- ✅ Saying "माझ्याकडे 20 क्विंटल कांदा आहे, कुठे विकू?" gets a spoken Lasalgaon answer + cards

## Phase 5 — Polish, deploy, rehearse (2:35 – 3:00)
- [ ] PWA manifest + icons (installable), large tap targets, empty/loading states
- [ ] M9 Profile (language, location toggle, logout)
- [ ] Final design pass: `impeccable` (polish / harden) → `web-design-guidelines` audit → `vercel-react-best-practices` quick review
- [ ] Click-through test of the full loop with `webapp-testing` (Playwright); use `browser-skill` on the live Cloudflare URL only if needed
- [ ] `npm run build` → Cloudflare Pages production; set `VITE_CONVEX_URL`, `VITE_ELEVENLABS_AGENT_ID`; Convex prod deploy + re-seed
- [ ] Check Convex MCP `logs` (status failure) — zero errors
- [ ] Record a 60-sec backup demo video
- [ ] Rehearse demo script (below) twice
- ✅ Live URL works on a phone over mobile data

---

## Demo script (≈3 min)
1. **Problem (20s):** Ramesh, 20 qtl onion, nearest mandi vs real money in hand.
2. **Voice (45s):** phone → mic → Marathi question → agent answers Lasalgaon ₹40,400 → map.
3. **Join lot (30s):** "3 farmers nearby" → Join Lot #12.
4. **FPO (45s):** laptop → Lot #12 fills live → add buyer ₹2,200 → assign truck MH 15 AB 1234.
5. **Close loop (30s):** phone shows truck + Call driver → FPO marks paid → ✓ on phone.
6. **Impact (10s):** extra ₹ per quintal, responsible design, future scope.

## Cut list (if behind schedule, drop in this order)
1. D4 Farmers list → 2. M9 Profile → 3. PWA install polish → 4. Map on FPO screens → 5. Grade / ready date fields.
**Never cut:** ranking + map, join lot, FPO live table, mark paid, voice agent.

## Fallbacks
| Failure | Fallback |
|---|---|
| Voice fails on stage | Typed form — same result screen |
| Marathi voice missing | Hindi voice, Marathi UI text |
| Venue Wi-Fi | Phone hotspot + backup video |
| Convex prod issue | Demo on dev deployment |
