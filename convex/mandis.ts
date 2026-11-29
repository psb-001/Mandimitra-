import { v } from "convex/values";
import { internalQuery, query, QueryCtx } from "./_generated/server";
import { distanceKm, netPrice } from "./lib/pricing";

export async function rankMandis(ctx: QueryCtx, crop: string, qty: number, lat: number, lng: number, limit = 5) {
  const prices = await ctx.db.query("prices").withIndex("by_crop", (q) => q.eq("crop", crop)).collect();
  const rows = [];
  for (const p of prices) {
    const m = await ctx.db.get(p.mandiId);
    if (!m) continue;
    const km = Math.round(distanceKm(lat, lng, m.lat, m.lng));
    const { costsPerQtl, netPerQtl } = netPrice({ modalPrice: p.modalPrice, km, ...m });
    rows.push({
      mandiId: m._id,
      name: m.name,
      district: m.district,
      lat: m.lat,
      lng: m.lng,
      km,
      modalPrice: p.modalPrice,
      costsPerQtl,
      netPerQtl,
      total: netPerQtl * qty,
      date: p.date,
      source: p.source,
    });
  }
  rows.sort((a, b) => b.total - a.total);
  const nearest = [...rows].sort((a, b) => a.km - b.km)[0];
  return { top: rows.slice(0, limit), nearestTotal: nearest?.total ?? null, nearestName: nearest?.name ?? null };
}

export const rank = query({
  args: { crop: v.string(), qty: v.number(), lat: v.number(), lng: v.number() },
  handler: (ctx, a) => rankMandis(ctx, a.crop, a.qty, a.lat, a.lng, Infinity),
});

export const rankInternal = internalQuery({
  args: { crop: v.string(), qty: v.number(), lat: v.number(), lng: v.number() },
  handler: (ctx, a) => rankMandis(ctx, a.crop, a.qty, a.lat, a.lng, 3),
});

export const list = query({ args: {}, handler: (ctx) => ctx.db.query("mandis").collect() });
