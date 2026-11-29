# Mandi Mitra

**Right mandi. Right price. In your language.** A voice-first app (English, Hindi, Marathi) that helps small farmers in Maharashtra decide where to sell, join group lots to share transport, and track the truck and their payment.

Built for Pune Hacks PS04 by team **Unknown God** (Prathamesh Bhujbal).

Live: https://mandi-mitra.yolosoftwares.workers.dev

## Features

**Farmer (mobile PWA)**
- **Tap and ask:** an ElevenLabs voice agent understands Marathi, Hindi and English. It knows the farmer's listed produce, calls a live price tool and speaks the best mandi plus the money in hand.
- **Best mandi:** every mandi with today's Agmarknet price, ranked by money in hand after transport, commission and labour. Sort by money or distance, with a map.
- **Group lots:** see the stage, buyer, truck and target mandi before joining. Join to share a truck; leave any time before a truck is booked.
- **Payments:** see the pending or paid amount with its UPI reference, and flag one that wasn't received.
- **Installable PWA:** works offline for the app shell and map tiles.

**FPO (desktop dashboard)**
- Create lots, set the buyer and offer, assign trucks, mark payments paid, and view farmers.

## Stack

- React 19, Vite, TypeScript, Tailwind v4, Cloudflare Kumo UI
- Convex: database, reactive queries, auth, HTTP endpoint
- ElevenLabs Conversational AI with client tools `get_best_mandi`, `get_my_produce` and language detection
- Agmarknet (data.gov.in) prices, OpenStreetMap / Leaflet, Nominatim geocoding
- Hosted on Cloudflare Workers (static assets)

## Run locally

```bash
npm install
cp .env.example .env.local      # fill VITE_CONVEX_URL, VITE_ELEVENLABS_AGENT_ID
npx convex dev                  # backend (first run links a Convex project)
npx convex run seed:all         # mandis + demo users
npx convex run seedDemo:demo    # extra farmers + group lots
npm run dev
```

**Live prices:** `npm run prices:live` fetches today's Maharashtra prices from Agmarknet every 3 hours and imports them into Convex. data.gov.in blocks cloud IPs, so this runs from your machine. Set `DATA_GOV_API_KEY` for faster pulls.

**Voice agent:** `ELEVENLABS_API_KEY=... node scripts/create-agent.mjs` creates or updates the agent.

**Deploy:** `npm run deploy` builds the app and deploys it to Cloudflare Workers.

## Demo accounts

Password `mandi123`, or use **Switch demo account** on the login screen.

| Phone | Role |
|---|---|
| 9000000001 | Sunita Pawar, FPO manager |
| 9000000002 | Ramesh Jadhav, farmer, Pimpalgaon |
| 9000000003 – 12 | More farmers across Nashik, Pune and Ahmednagar |

## How the money-in-hand ranking works

`net per quintal = modal price − transport (₹2.5/km, ×0.6 when sharing a lot) − commission % − labour`

Prices come from Agmarknet and may change; the app always shows the source and date.
