import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { findVillage } from "./lib/villages";
import { matchCrop } from "./lib/crops";

const http = httpRouter();
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type", "Content-Type": "application/json" };

// Tool endpoint for the ElevenLabs agent: POST { crop, qty, village }
http.route({
  path: "/best-mandi",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const body = (await req.json().catch(() => ({}))) as { crop?: string; qty?: number | string; village?: string };
    const crop = matchCrop(String(body.crop ?? ""), await ctx.runQuery(api.prices.crops, {}))?.key;
    const qty = Number(body.qty) || 10;
    if (!crop) {
      return new Response(JSON.stringify({ error: "No mandi price today for that crop." }), { status: 200, headers: cors });
    }
    const village = findVillage(body.village);
    const r = await ctx.runQuery(internal.mandis.rankInternal, { crop, qty, lat: village.lat, lng: village.lng });
    const best = r.top[0];
    return new Response(
      JSON.stringify({
        crop,
        qty,
        village: village.name,
        best: best && { mandi: best.name, km: best.km, pricePerQtl: best.modalPrice, costsPerQtl: best.costsPerQtl, moneyInHand: best.total },
        others: r.top.slice(1).map((m: { name: string; km: number; total: number }) => ({ mandi: m.name, km: m.km, moneyInHand: m.total })),
        extraVsNearest: best && r.nearestTotal !== null ? best.total - r.nearestTotal : 0,
        nearestMandi: r.nearestName,
        source: `Agmarknet ${best?.date ?? ""}`,
        note: "Prices may change. Not guaranteed.",
      }),
      { status: 200, headers: cors },
    );
  }),
});

http.route({ path: "/best-mandi", method: "OPTIONS", handler: httpAction(async () => new Response(null, { headers: cors })) });

export default http;
