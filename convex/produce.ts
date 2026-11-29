import { v } from "convex/values";
import { mutation, query, QueryCtx } from "./_generated/server";
import { Doc } from "./_generated/dataModel";
import { getUser, requireUser } from "./auth";
import { checkPhoto } from "./lib/photoCheck";

// Photo proof of grade: where/when each photo was taken, checked against the farmer's village.
const photoIn = v.object({
  storageId: v.id("_storage"),
  deviceLat: v.number(), // phone GPS at upload time (required)
  deviceLng: v.number(),
  accuracyM: v.optional(v.number()),
  exifLat: v.optional(v.number()), // GPS stored inside the photo, if any
  exifLng: v.optional(v.number()),
  takenAt: v.optional(v.number()), // photo's own timestamp (ms)
  source: v.union(v.literal("camera"), v.literal("gallery")),
});

/** Signed URLs + verdicts for display (farmer's own list and FPO lot view). */
export async function photoViews(ctx: QueryCtx, p: Doc<"produce">) {
  const out = [];
  for (const ph of p.photos ?? []) out.push({ ...ph, url: await ctx.storage.getUrl(ph.storageId) });
  return out;
}

export const mine = query({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, { token }) => {
    const u = await getUser(ctx, token);
    if (!u) return [];
    const items = await ctx.db.query("produce").withIndex("by_farmer", (q) => q.eq("farmerId", u._id)).order("desc").collect();
    return Promise.all(items.map(async (p) => ({ ...p, photos: await photoViews(ctx, p) })));
  },
});

export const uploadUrl = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx, token, "farmer");
    return ctx.storage.generateUploadUrl();
  },
});

export const add = mutation({
  args: {
    token: v.string(),
    crop: v.string(),
    qty: v.number(),
    grade: v.string(),
    readyDate: v.string(),
    photos: v.optional(v.array(photoIn)),
  },
  handler: async (ctx, { token, photos = [], ...p }) => {
    const u = await requireUser(ctx, token, "farmer");
    if (!(p.qty > 0 && p.qty <= 1000)) throw new Error("Quantity must be 1–1000 quintal");
    if (photos.length === 0) throw new Error("Add at least one photo of your produce");
    if (photos.length > 3) throw new Error("Up to 3 photos");
    const now = Date.now();
    const checked = photos.map((ph) => ({ ...ph, uploadedAt: now, ...checkPhoto(ph, u, now) }));
    return ctx.db.insert("produce", { farmerId: u._id, ...p, photos: checked });
  },
});

export const remove = mutation({
  args: { token: v.string(), id: v.id("produce") },
  handler: async (ctx, { token, id }) => {
    const u = await requireUser(ctx, token, "farmer");
    const p = await ctx.db.get(id);
    if (p?.farmerId !== u._id) return;
    for (const ph of p.photos ?? []) await ctx.storage.delete(ph.storageId);
    await ctx.db.delete(id);
  },
});

/** FPO: every produce listing from farmers in this FPO, with photo proof and contact details. */
export const forFpo = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token, "fpo");
    if (!u.fpoId) return [];
    const farmers = (await ctx.db.query("users").collect()).filter((f) => f.role === "farmer" && f.fpoId === u.fpoId);
    const out = [];
    for (const f of farmers) {
      const items = await ctx.db.query("produce").withIndex("by_farmer", (q) => q.eq("farmerId", f._id)).collect();
      for (const p of items) {
        out.push({
          _id: p._id,
          crop: p.crop,
          qty: p.qty,
          grade: p.grade,
          readyDate: p.readyDate,
          farmer: { name: f.name, phone: f.phone, village: f.village },
          photos: await photoViews(ctx, p),
          latest: Math.max(p._creationTime, ...(p.photos ?? []).map((x) => x.uploadedAt)),
        });
      }
    }
    return out.sort((a, b) => b.latest - a.latest);
  },
});
