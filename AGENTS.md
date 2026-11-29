# AGENTS.md — Mandi Mitra

Instructions for any AI coding agent working in this repo. Read this first, then `PRD.md` (what) and `PLAN.md` (order of work).

## Context
- **Product:** Mandi Mitra — voice-first, multilingual PWA that tells farmers which mandi gives the most *money in hand*, lets them join group lots, and gives FPOs a live dashboard for lots, trucks and payment status.
- **Event:** Pune Hacks by Nerds Room, PS 04 (Farmers • Markets & Fair Income). **Build window: 3 hours.** Working end-to-end demo beats feature count.
- **Team:** Unknown God — Prathamesh Bhujbal.

## Tech stack (do not swap without asking)
| Layer | Choice |
|---|---|
| Frontend | React + Vite + TypeScript, `@cloudflare/kumo` UI, `react-router-dom`, `react-i18next`, `vite-plugin-pwa` |
| Backend | **Convex** — schema, queries, mutations, HTTP actions, Convex Auth (password provider) |
| Voice | **ElevenLabs Conversational Agent** via `@elevenlabs/react` (browser SDK) |
| Maps | `leaflet` + `react-leaflet` + OpenStreetMap tiles (no API key) |
| Data | Agmarknet mandi prices (data.gov.in), pre-seeded into Convex |
| Hosting | Cloudflare Pages (frontend) + Convex cloud (backend) |

Not allowed in the 3-hour scope: Next.js, Python/FastAPI, Supabase, Google Maps, payment gateways, SMS/OTP, native Expo builds.

## Connected MCP servers — use them
- **Convex MCP** — `status` (get deploymentSelector first), `tables`, `functionSpec`, `data`, `run`, `runOneoffQuery`, `logs`, `envSet/envGet`. Use it to verify schema, seed data, test functions and read errors instead of guessing. Default to the **dev** deployment.
- **Cloudflare MCP** — check Workers/Pages, KV/R2/D1 only if needed; search Cloudflare docs before deploy questions. We deploy the Vite build to **Cloudflare Pages**.
- **ElevenLabs MCP** — `create_agent`, `get_agent`, `list_agents`, `simulate_conversation`. ⚠️ Calls can cost credits: only call when the user asks. Never place outbound calls.
- **Paper MCP** — file "Mandi Mitra" holds the wireframes (M0–M9 mobile, D0–D5 desktop). Use `get_screenshot` / `get_jsx` to match layouts. Wireframes are structure, not final visual style.

## Frontend agent: Kombai
- **Kombai** is the frontend coding agent for this repo. It builds React screens from the Paper wireframes (M0–M9, D0–D5) plus `PRD.md`.
- Kombai stack settings: React + Vite + TypeScript, `@cloudflare/kumo` components, `react-router-dom`, `react-i18next`. No other UI kit.
- Kombai owns `src/farmer/**`, `src/fpo/**`, `src/components/**`. It must **not** touch `convex/**`. Data flows only through Convex hooks (`useQuery` / `useMutation`) using the function names in `PRD.md §8`.
- Each Kombai output gets reviewed against the skills below before merge.

## Skills to load (installed in `~/.claude/skills/` and `~/.agents/skills/`)
| When | Skill | Use it for |
|---|---|---|
| Before designing any screen | `frontend-design` | Visual direction, typography, avoiding templated look |
| Choosing palette / type / components | `ui-ux-pro-max` | Style, color, font pairing, UX rules, chart picks for the FPO dashboard |
| Modern polish / redesign passes | `impeccable` | Hierarchy, layout, color, motion, copy, empty/loading states; `DESIGN.md` for tokens |
| Quick cleanup after each screen | `baseline-ui` | Fix spacing, hierarchy, small layout issues fast |
| Mobile farmer app | `mobile-responsiveness` | Mobile-first layout, touch targets, viewport, bottom nav |
| Code review of UI | `web-design-guidelines` | Accessibility & Web Interface Guidelines audit |
| React code quality | `vercel-react-best-practices` | Re-render, bundle size, data-fetch patterns |
| Testing flows | `webapp-testing` (Playwright) | Click through farmer → FPO loop, screenshots |
| Live browser checks | `browser-skill` | Only if needed: test the deployed Cloudflare URL in a real logged-in browser |

Rules:
- Load the skill **before** the work it covers. Don't load all at once; follow the phase mapping in `PLAN.md`.
- Wireframes define **structure**. `frontend-design` + `ui-ux-pro-max` + `impeccable` define the **final look**. Record the chosen direction in `DESIGN.md` (colors, type scale, radius, spacing) so Kombai and humans stay consistent.
- Farmer UI accessibility beats style: contrast ≥ 4.5:1, body ≥ 16px, tap targets ≥ 48px, Devanagari text must not clip (check line-height).

## Repo layout (target)
```
mandi-mitra/
  src/
    app/ (routes, providers)
    farmer/ (M0–M9 screens)
    fpo/ (D0–D5 screens)
    components/ (MandiCard, LotCard, MapView, VoiceButton, LangSwitch)
    i18n/ (en.json, hi.json, mr.json)
    lib/ (netPrice.ts, distance.ts)
  convex/
    schema.ts, auth.ts, http.ts
    mandis.ts, produce.ts, lots.ts, trucks.ts, payments.ts, seed.ts
  public/ (manifest icons)
  data/ (agmarknet_seed.json, mandis.json)
```

## Domain rules (non-negotiable)
1. **Net price** = `modalPrice − transportPerQtl − commissionPerQtl − labourPerQtl`; total = net × qty. Keep it in one pure function `lib/netPrice.ts` (and its Convex twin) with unit tests.
2. Distance = haversine straight line, always labelled **"≈ km"**.
3. Every price shown must display **source + date** ("Agmarknet · 28 Nov") and the note "Prices may change, not guaranteed".
4. **Privacy:** never expose another farmer's exact location or phone. Lot members see first name + village only. Location is opt-in (consent checkbox stored on user).
5. Collect minimum data: no Aadhaar, no bank details. Payments are **recorded**, not processed (UPI ref text field).
6. All user-facing strings go through i18n (EN / HI / MR). No hard-coded copy in components.
7. Farmer UI: large tap targets (≥ 48px), big text (≥ 16px body). FPO UI may be denser.

## Convex conventions
- Always validate args with `v.*`. Check role (`farmer` | `fpo`) inside every mutation.
- Use indexes (`by_crop`, `by_lot`, `by_farmer`) — no full table scans in queries.
- Realtime is the demo's wow: FPO dashboard and farmer lot screen must use `useQuery`, never polling.
- HTTP action `POST /best-mandi` (body `{crop, qty, village|lat,lng}`) returns top 3 mandis — this is the ElevenLabs tool endpoint. Return short, speakable JSON.

## ElevenLabs agent
- Prompt persona: "Mandi Mitra" — speaks simple Marathi/Hindi/English, asks crop → quantity → village, calls `best_mandi`, explains top result in one or two sentences, never promises prices.
- Tool: webhook → Convex `https://<deployment>.convex.site/best-mandi`.
- Pass the UI language as a session override. Verify Marathi support in the agent settings; fall back to Hindi voice + Marathi UI if missing.

## Workflow for agents
- Follow `PLAN.md` phase order. Finish and verify a phase before starting the next.
- **Typed form must work before voice is added** — voice is an enhancement, never a dependency.
- After each phase: run `npm run build`, check Convex logs via MCP, click through the flow.
- Keep commits small; don't commit `.env*`. Secrets: `VITE_CONVEX_URL`, `VITE_ELEVENLABS_AGENT_ID`, `DATA_GOV_API_KEY` (Convex env).
- If something is out of scope, add it to `PRD.md → Future scope` instead of building it.
