import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getUser, requireUser } from "./auth";

export const mine = query({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, { token }) => {
    const u = await getUser(ctx, token);
    if (!u) return [];
    return ctx.db.query("produce").withIndex("by_farmer", (q) => q.eq("farmerId", u._id)).order("desc").collect();
  },
});

export const add = mutation({
  args: { token: v.string(), crop: v.string(), qty: v.number(), grade: v.string(), readyDate: v.string() },
  handler: async (ctx, { token, ...p }) => {
    const u = await requireUser(ctx, token, "farmer");
    if (!(p.qty > 0 && p.qty <= 1000)) throw new Error("Quantity must be 1–1000 quintal");
    return ctx.db.insert("produce", { farmerId: u._id, ...p });
  },
});

export const remove = mutation({
  args: { token: v.string(), id: v.id("produce") },
  handler: async (ctx, { token, id }) => {
    const u = await requireUser(ctx, token, "farmer");
    const p = await ctx.db.get(id);
    if (p?.farmerId === u._id) await ctx.db.delete(id);
  },
});
