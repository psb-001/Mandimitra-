import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery, query } from "./_generated/server";
import { internal } from "./_generated/api";
import mandiSeed from "../data/mandis.json";
import { cropKey } from "./lib/crops";

const RESOURCE = "9ef84268-d588-465a-a308-a864a43d0070"; // Agmarknet daily prices (data.gov.in)
const SAMPLE_KEY = "579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b"; // public, 10 rows/call
const STATE = "Maharashtra";

type Raw = { market: string; district: string; commodity: string; min_price: string; max_price: string; modal_price: string; arrival_date: string };

/** "APMC Lasalgaon(Niphad) " → { key: "lasalgaon", name: "Lasalgaon" } (alias-aware). */
function marketKey(market: string) {
  const base = market.trim().replace(/^apmc\s+/i, "").split("(")[0].trim();
  const lower = base.toLowerCase();
  const known = mandiSeed.find((m) => m.aliases.some((a) => lower === a || lower.startsWith(a)));
  return { key: known?.key ?? cropKey(base), name: base };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Pulls today's Maharashtra prices for every commodity and stores them. Runs on a cron. */
export const refresh = internalAction({
  args: {},
  handler: async (ctx): Promise<{ fetched: number; stored: number; newMarkets: number; summary: string }> => {
    const apiKey = process.env.DATA_GOV_API_KEY || SAMPLE_KEY;
    const limit = apiKey === SAMPLE_KEY ? 10 : 1000;
    const rows: Raw[] = [];
    let total = Infinity;
    for (let offset = 0; offset < total && offset < 5000; offset += limit) {
      const url = new URL(`https://api.data.gov.in/resource/${RESOURCE}`);
      url.searchParams.set("api-key", apiKey);
      url.searchParams.set("format", "json");
      url.searchParams.set("limit", String(limit));
      url.searchParams.set("offset", String(offset));
      url.searchParams.set("filters[state.keyword]", STATE);
      let res: Response | null = null;
      for (let attempt = 0; attempt < 5; attempt++) {
        // data.gov.in is flaky: retry rate limits, 5xx and network errors.
        res = await fetch(url, { headers: { "User-Agent": "MandiMitra/0.1", Accept: "application/json" } }).catch(() => null);
        if (res && res.status !== 429 && res.status < 500) break;
        await sleep(2000 * (attempt + 1));
      }
      if (!res || !res.ok) throw new Error(`data.gov.in ${res?.status} at offset ${offset}`);
      const json = (await res.json()) as { total?: number; records?: Raw[] };
      total = json.total ?? 0;
      rows.push(...(json.records ?? []));
      if (!json.records?.length) break;
    }

    return await ctx.runAction(internal.prices.importRows, { rows });
  },
});

/**
 * Geocodes new markets and stores prices. Called by `refresh` (cron) and by
 * scripts/fetch-prices.mjs, which fetches from a local machine when data.gov.in
 * refuses connections from cloud servers.
 */
export const importRows = internalAction({
  args: {
    rows: v.array(v.object({
      market: v.string(), district: v.string(), commodity: v.string(),
      min_price: v.string(), max_price: v.string(), modal_price: v.string(), arrival_date: v.string(),
    })),
  },
  handler: async (ctx, { rows }): Promise<{ fetched: number; stored: number; newMarkets: number; summary: string }> => {
    // Geocode markets we don't know yet (OpenStreetMap Nominatim, max 1 req/sec).
    const markets = new Map<string, { key: string; name: string; district: string }>();
    for (const r of rows) {
      const m = marketKey(r.market);
      if (!markets.has(m.key)) markets.set(m.key, { ...m, district: r.district });
    }
    const unknown: string[] = await ctx.runQuery(internal.prices.unknownMarkets, { keys: [...markets.keys()] });
    for (const key of unknown) {
      const m = markets.get(key)!;
      let hit: { lat: number; lng: number } | null = null;
      for (const q of [`${m.name} APMC, ${m.district}, ${STATE}, India`, `${m.name}, ${m.district}, ${STATE}, India`]) {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(q)}`, {
          headers: { "User-Agent": "MandiMitra/0.1 (hackathon demo)" },
        }).catch(() => null);
        if (!res) break; // geocoder unreachable: try again on the next refresh
        const found = res.ok ? ((await res.json()) as { lat: string; lon: string }[])[0] : undefined;
        await sleep(1100);
        if (found) { hit = { lat: Number(found.lat), lng: Number(found.lon) }; break; }
      }
      if (hit) await ctx.runMutation(internal.prices.saveGeo, { key, ...hit });
    }

    // Ingest in batches to stay well within mutation limits.
    let stored = 0;
    for (let i = 0; i < rows.length; i += 250) {
      stored += (await ctx.runMutation(internal.prices.ingest, {
        rows: rows.slice(i, i + 250).map((r) => ({
          ...marketKey(r.market),
          district: r.district,
          commodity: r.commodity.trim(),
          minPrice: Number(r.min_price),
          maxPrice: Number(r.max_price),
          modalPrice: Number(r.modal_price),
          date: r.arrival_date,
        })),
      })) as number;
    }
    const summary = `${rows.length} records · ${markets.size} mandis · ${new Set(rows.map((r) => r.commodity)).size} crops · ${rows[0]?.arrival_date ?? "-"}`;
    await ctx.runMutation(internal.prices.setMeta, { key: "lastRefresh", value: summary });
    return { fetched: rows.length, stored, newMarkets: unknown.length, summary };
  },
});

export const unknownMarkets = internalQuery({
  args: { keys: v.array(v.string()) },
  handler: async (ctx, { keys }) => {
    const out: string[] = [];
    for (const key of keys) {
      const known = await ctx.db.query("mandis").withIndex("by_key", (q) => q.eq("key", key)).first();
      const cached = await ctx.db.query("geocache").withIndex("by_key", (q) => q.eq("key", key)).first();
      if (!known && !cached) out.push(key);
    }
    return out;
  },
});

export const saveGeo = internalMutation({
  args: { key: v.string(), lat: v.optional(v.number()), lng: v.optional(v.number()) },
  handler: async (ctx, a) => {
    await ctx.db.insert("geocache", a);
  },
});

export const setMeta = internalMutation({
  args: { key: v.string(), value: v.string() },
  handler: async (ctx, { key, value }) => {
    const old = await ctx.db.query("meta").withIndex("by_key", (q) => q.eq("key", key)).first();
    if (old) await ctx.db.patch(old._id, { value, at: Date.now() });
    else await ctx.db.insert("meta", { key, value, at: Date.now() });
  },
});

export const ingest = internalMutation({
  args: {
    rows: v.array(v.object({
      key: v.string(), name: v.string(), district: v.string(), commodity: v.string(),
      minPrice: v.number(), maxPrice: v.number(), modalPrice: v.number(), date: v.string(),
    })),
  },
  handler: async (ctx, { rows }) => {
    // Average multiple varieties per (mandi, crop); drop junk values (< ₹100/qtl).
    const groups = new Map<string, typeof rows>();
    for (const r of rows) {
      if (!(r.modalPrice >= 100)) continue;
      const g = `${r.key}|${cropKey(r.commodity)}`;
      groups.set(g, [...(groups.get(g) ?? []), r]);
    }
    let stored = 0;
    for (const [g, rs] of groups) {
      const [key, crop] = g.split("|");
      let mandi = await ctx.db.query("mandis").withIndex("by_key", (q) => q.eq("key", key)).first();
      if (!mandi) {
        const geo = await ctx.db.query("geocache").withIndex("by_key", (q) => q.eq("key", key)).first();
        if (geo?.lat === undefined || geo.lng === undefined) continue; // can't place it on the map
        const id = await ctx.db.insert("mandis", {
          key, name: `${rs[0].name} APMC`, district: rs[0].district, lat: geo.lat, lng: geo.lng, commissionPct: 4, labourPerQtl: 15,
        });
        mandi = (await ctx.db.get(id))!;
      }
      const avg = Math.round(rs.reduce((s, r) => s + r.modalPrice, 0) / rs.length);
      const doc = {
        mandiId: mandi._id, crop, commodity: rs[0].commodity, modalPrice: avg,
        minPrice: Math.min(...rs.map((r) => r.minPrice)), maxPrice: Math.max(...rs.map((r) => r.maxPrice)),
        date: rs[0].date, source: "Agmarknet (data.gov.in)",
      };
      const old = await ctx.db.query("prices").withIndex("by_mandi_crop", (q) => q.eq("mandiId", mandi!._id).eq("crop", crop)).first();
      if (old) await ctx.db.replace(old._id, doc);
      else await ctx.db.insert("prices", doc);
      stored++;
    }
    return stored;
  },
});

/** All crops with at least one mandi price, most widely traded first. */
export const crops = query({
  args: {},
  handler: async (ctx) => {
    const byCrop = new Map<string, { key: string; name: string; mandis: number }>();
    for (const p of await ctx.db.query("prices").collect()) {
      const c = byCrop.get(p.crop) ?? { key: p.crop, name: p.commodity ?? p.crop, mandis: 0 };
      c.mandis++;
      byCrop.set(p.crop, c);
    }
    return [...byCrop.values()].sort((a, b) => b.mandis - a.mandis || a.name.localeCompare(b.name));
  },
});

export const status = query({
  args: {},
  handler: async (ctx) => {
    const m = await ctx.db.query("meta").withIndex("by_key", (q) => q.eq("key", "lastRefresh")).first();
    return m ? { summary: m.value, at: m.at } : null;
  },
});
