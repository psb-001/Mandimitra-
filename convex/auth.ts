import { v } from "convex/values";
import { mutation, query, QueryCtx, MutationCtx } from "./_generated/server";
import { Doc } from "./_generated/dataModel";
import { lang, role } from "./schema";

const enc = new TextEncoder();
export async function hash(password: string, salt: string) {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(`${salt}:${password}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export function randomHex(n = 24) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function getUser(ctx: QueryCtx | MutationCtx, token: string | undefined | null) {
  if (!token) return null;
  const s = await ctx.db.query("sessions").withIndex("by_token", (q) => q.eq("token", token)).unique();
  return s ? await ctx.db.get(s.userId) : null;
}
export async function requireUser(ctx: QueryCtx | MutationCtx, token: string, need?: Doc<"users">["role"]) {
  const u = await getUser(ctx, token);
  if (!u) throw new Error("Not logged in");
  if (need && u.role !== need) throw new Error("Not allowed");
  return u;
}

async function startSession(ctx: MutationCtx, userId: Doc<"users">["_id"]) {
  const token = randomHex();
  await ctx.db.insert("sessions", { userId, token });
  return token;
}

export const register = mutation({
  args: {
    name: v.string(),
    phone: v.string(),
    password: v.string(),
    role,
    village: v.string(),
    lat: v.number(),
    lng: v.number(),
    lang,
    locationConsent: v.boolean(),
    fpoName: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    const phone = a.phone.replace(/\D/g, "").slice(-10);
    if (phone.length !== 10) throw new Error("Enter a 10-digit phone number");
    if (a.password.length < 6) throw new Error("Password must be at least 6 characters");
    const exists = await ctx.db.query("users").withIndex("by_phone", (q) => q.eq("phone", phone)).unique();
    if (exists) throw new Error("Phone already registered");

    const salt = randomHex(8);
    // Demo: every farmer joins the first FPO; an FPO manager creates their own.
    let fpoId = (await ctx.db.query("fpos").first())?._id;
    const userId = await ctx.db.insert("users", {
      name: a.name.trim(),
      phone,
      passwordHash: await hash(a.password, salt),
      salt,
      role: a.role,
      village: a.village,
      lat: a.lat,
      lng: a.lng,
      lang: a.lang,
      locationConsent: a.locationConsent,
      fpoId,
    });
    if (a.role === "fpo") {
      fpoId = await ctx.db.insert("fpos", { name: a.fpoName?.trim() || `${a.village} FPO`, district: a.village, managerId: userId });
      await ctx.db.patch(userId, { fpoId });
    }
    return await startSession(ctx, userId);
  },
});

export const login = mutation({
  args: { phone: v.string(), password: v.string() },
  handler: async (ctx, { phone, password }) => {
    const p = phone.replace(/\D/g, "").slice(-10);
    const u = await ctx.db.query("users").withIndex("by_phone", (q) => q.eq("phone", p)).unique();
    if (!u || (await hash(password, u.salt)) !== u.passwordHash) throw new Error("Wrong phone or password");
    return await startSession(ctx, u._id);
  },
});

export const logout = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const s = await ctx.db.query("sessions").withIndex("by_token", (q) => q.eq("token", token)).unique();
    if (s) await ctx.db.delete(s._id);
  },
});

export const me = query({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, { token }) => {
    const u = await getUser(ctx, token);
    if (!u) return null;
    const fpo = u.fpoId ? await ctx.db.get(u.fpoId) : null;
    const { passwordHash, salt, ...safe } = u;
    return { ...safe, fpoName: fpo?.name ?? null };
  },
});

export const updateSettings = mutation({
  args: { token: v.string(), lang: v.optional(lang), locationConsent: v.optional(v.boolean()) },
  handler: async (ctx, { token, ...patch }) => {
    const u = await requireUser(ctx, token);
    await ctx.db.patch(u._id, Object.fromEntries(Object.entries(patch).filter(([, x]) => x !== undefined)));
  },
});
