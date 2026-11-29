// Live mandi prices: pulls today's Agmarknet (data.gov.in) records for Maharashtra —
// every commodity — and imports them into Convex (new mandis are geocoded there).
//
//   node scripts/fetch-prices.mjs           # one refresh
//   node scripts/fetch-prices.mjs --watch   # refresh every 3 hours (keep running during the demo)
//
// data.gov.in blocks requests from cloud servers, so this runs from your machine.
// Set DATA_GOV_API_KEY (free at data.gov.in) for 1000 rows/call instead of 10.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const KEY = process.env.DATA_GOV_API_KEY || "579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b";
const LIMIT = process.env.DATA_GOV_API_KEY ? 1000 : 10;
const RESOURCE = "9ef84268-d588-465a-a308-a864a43d0070";
const STATE = "Maharashtra";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function page(offset) {
  const url = new URL(`https://api.data.gov.in/resource/${RESOURCE}`);
  url.searchParams.set("api-key", KEY);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", String(LIMIT));
  url.searchParams.set("offset", String(offset));
  url.searchParams.set("filters[state.keyword]", STATE);
  for (let attempt = 0; attempt < 12; attempt++) {
    const res = await fetch(url).catch(() => null);
    if (res?.ok) return res.json();
    await sleep(Math.min(30000, 3000 * (attempt + 1))); // rate limited or flaky
  }
  throw new Error(`data.gov.in failed at offset ${offset}`);
}

async function refresh() {
  const rows = [];
  let total = Infinity;
  for (let offset = 0; offset < total; offset += LIMIT) {
    const json = await page(offset);
    total = json.total ?? 0;
    const recs = json.records ?? [];
    if (!recs.length) break;
    rows.push(...recs.map((r) => ({
      market: r.market, district: r.district, commodity: r.commodity,
      min_price: String(r.min_price), max_price: String(r.max_price), modal_price: String(r.modal_price),
      arrival_date: r.arrival_date,
    })));
    process.stdout.write(`\rfetched ${rows.length}/${total}`);
    await sleep(400); // stay under the public key's rate limit
  }
  console.log();
  writeFileSync(new URL("../data/agmarknet_latest.json", import.meta.url), JSON.stringify(rows, null, 1));
  const out = execFileSync("npx", ["convex", "run", "prices:importRows", JSON.stringify({ rows })], {
    cwd: new URL("..", import.meta.url).pathname,
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
  console.log(new Date().toLocaleString(), out.trim());
}

await refresh();
if (process.argv.includes("--watch")) {
  setInterval(() => refresh().catch((e) => console.error(e.message)), 3 * 60 * 60 * 1000);
}
