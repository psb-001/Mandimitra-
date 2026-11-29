# Mandi Mitra

**Right mandi. Right price. In your language.**

Mandi Mitra is a voice-first app for small farmers in Maharashtra. A farmer asks in Marathi, Hindi or English, for example *"I have 20 quintals of onion, where should I sell?"* The app answers with the mandi that puts the most money in hand after transport, commission and labour. Farmers can pool produce into group lots to share a truck, prove quality with geotagged photos, and track their truck and payment. Farmer Producer Organisations (FPOs) run everything from a desktop dashboard.

Built for **Pune Hacks · PS04** by team **Unknown God** (Prathamesh Bhujbal).

- **Live app:** https://mandi-mitra.yolosoftwares.workers.dev
- **Demo login:** phone `9000000002` (farmer) or `9000000001` (FPO), password `mandi123`

---

## The problem

- Most small farmers sell at the nearest mandi and don't know that another mandi 30 km away may pay ₹1,000+ more per quintal.
- Price apps show raw rates. They don't show the money actually received after transport, commission and labour.
- A single farmer with 10 quintals can't fill a truck, so transport eats the profit.
- Many farmers can't comfortably read English apps or type. They need to *talk*.
- Buyers pay less when they can't trust quality, and farmers can't prove it.

## The solution

| | What it does |
|---|---|
| 🎙️ **Tap and ask (voice AI)** | An ElevenLabs conversational agent talks in Marathi, Hindi or English. It knows the farmer's listed produce, calls a live price tool, and speaks the best mandi and the rupees in hand. |
| 💰 **Best mandi** | Every mandi with today's Agmarknet price, ranked by **net money in hand**, not raw price. Sort by money or distance, with all mandis on a map and distances in km. |
| 🏷️ **Grade-based price** | Grades A / B / C map to the top, modal and low end of the day's price range, so better quality earns more. |
| 📸 **Geotagged photo proof** | The farmer takes or uploads 1–3 photos with live location. The server checks photo GPS, distance from the farm and photo age, then marks each photo *Verified*, *Phone location only*, *Mismatch*, *Far from farm* or *Old*. |
| 🚚 **Group lots** | Nearby farmers pool the same crop to fill a truck, which cuts transport about 40%. Buyer, truck, pickup and target mandi are visible **before** joining, and farmers can leave before a truck is booked. |
| ✅ **Payments** | Each farmer sees pending/paid status with the UPI reference and can flag a missing payment. |
| 🏢 **FPO dashboard** | Create lots, set buyer and offer, assign trucks, mark payments, view farmers, and browse every produce photo with the farmer's name, village and phone (one-tap call). |
| 📱 **Installable PWA** | Installs to the home screen, starts with a splash screen, works offline for saved screens and map tiles, and is light on rural networks. |

## How the "money in hand" ranking works

```
grade price     A = modal + (max − modal) / 2
                B = modal
                C = min + (modal − min) / 2

net / quintal = grade price
              − transport  (₹2.5 per km; × 0.6 when sharing a group lot)
              − commission %
              − labour

money in hand = net / quintal × quantity
```

Prices come from **Agmarknet (data.gov.in)**. The app always shows the price date and warns that rates can change.

## Architecture

```
 Farmer phone (PWA)            FPO desktop
 React + Kumo UI               React + Kumo UI
        │  voice (WebRTC / WebSocket)
        ▼
 ElevenLabs Conversational AI ──client tools──► get_best_mandi · get_my_produce
        │                                             │
        ▼                                             ▼
 Convex (database, reactive queries, auth, file storage, mutations)
        ▲
        │ every 3 h
 Agmarknet price import (data.gov.in)     OpenStreetMap / Leaflet · Nominatim
```

- **Frontend:** React 19, Vite, TypeScript, Tailwind v4, Cloudflare Kumo components with a playful custom theme, Phosphor icons, i18next (en / hi / mr).
- **Backend:** Convex holds users, produce, mandis, prices, lots, members, payments and photo storage. Queries are reactive, so the FPO dashboard and farmer screens update live.
- **Voice:** ElevenLabs agent with client tools, a language-detection tool, and language presets per locale. Phones connect over WebSocket for reliable audio; desktops use WebRTC.
- **Maps:** Leaflet with OpenStreetMap tiles, plus Nominatim geocoding for villages.
- **Hosting:** Cloudflare Workers (static assets, SPA routing) with a Workbox service worker.

## Screens

**Farmer:** Home (talk to Mitra, my lots, my produce) · Mandis (my crops only, grade, map, ranked list) · Group lots (join/leave, stage tracker) · Add produce (photos + location) · Payments · Profile / settings.

**FPO:** Overview (KPIs, open lots) · New lot · Lot detail (members, grade proof, buyer, truck) · Farmers · Produce photos · Payments.

## Demo accounts

Password `mandi123` for all, or use **Switch demo account** in the app.

| Phone | Who |
|---|---|
| 9000000001 | Sunita Pawar, FPO manager |
| 9000000002 | Ramesh Jadhav, farmer, Pimpalgaon Baswant |
| 9000000003 – 12 | More farmers across Nashik, Pune and Ahmednagar |

## Run locally

```bash
npm install
cp .env.example .env.local      # VITE_CONVEX_URL, VITE_ELEVENLABS_AGENT_ID
npx convex dev                  # backend (first run links a Convex project)
npx convex run seed:all         # mandis + demo users
npx convex run seedDemo:demo    # extra farmers + group lots
npm run dev
```

- **Live prices:** `npm run prices:live` pulls today's Maharashtra prices from Agmarknet every 3 hours. Set `DATA_GOV_API_KEY` for faster pulls.
- **Voice agent:** `ELEVENLABS_API_KEY=... node scripts/create-agent.mjs` creates or updates the agent and writes its id to `.env.local`.
- **Deploy:** `npm run deploy` builds the app and deploys it to Cloudflare Workers.

## Project structure

```
convex/            schema, queries & mutations (mandis, lots, produce, payments, auth)
  lib/             pricing, crop aliases, photo verification
scripts/           ElevenLabs agent setup, Agmarknet price import
src/farmer/        farmer mobile screens (Home, Voice, BestMandi, Lots, AddProduce, …)
src/fpo/           FPO dashboard (Overview, LotDetail, Farmers, Photos, Payments)
src/components/    Mascot, CropArt, MandiMap, PhotoProof, LocationStatus, …
src/i18n/          English, Hindi, Marathi strings
```

## Roadmap

- Feature-phone access: farmers call a number and talk to the same agent (IVR / SIP).
- AI-assisted grading from photos.
- Buyer app with bids on group lots.
- SMS / WhatsApp price alerts.

## Team

**Unknown God**: Prathamesh Bhujbal · Pune Hacks 2026, PS04.
