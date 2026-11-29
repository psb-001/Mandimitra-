import { v } from "convex/values";
import { mutation, query, MutationCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { getUser, requireUser } from "./auth";
import { photoViews } from "./produce";
import { distanceKm, gradePrice, netPrice } from "./lib/pricing";

const firstName = (n: string) => n.split(" ")[0];

async function estNetPerQtl(ctx: MutationCtx, lot: Doc<"lots">, pricePerQtl?: number) {
  const m = await ctx.db.get(lot.targetMandiId);
  if (!m) return 0;
  const price =
    pricePerQtl ??
    (await (async () => {
      const p = (await ctx.db.query("prices").withIndex("by_crop", (q) => q.eq("crop", lot.crop)).collect()).find((x) => x.mandiId === m._id);
      return p ? gradePrice(p, lot.grade) : 0;
    })());
  const km = Math.round(distanceKm(lot.pickupLat, lot.pickupLng, m.lat, m.lng));
  return netPrice({ modalPrice: price, km, commissionPct: m.commissionPct, labourPerQtl: m.labourPerQtl }, true).netPerQtl;
}

async function lotView(ctx: { db: MutationCtx["db"] | any }, lot: Doc<"lots">) {
  const mandi = await ctx.db.get(lot.targetMandiId);
  const truck = await ctx.db.query("trucks").withIndex("by_lot", (q: any) => q.eq("lotId", lot._id)).first();
  const members = await ctx.db.query("lotMembers").withIndex("by_lot", (q: any) => q.eq("lotId", lot._id)).collect();
  return { ...lot, mandiName: mandi?.name ?? "", truck, memberCount: members.length };
}

/* ---------- Farmer ---------- */

export const nearby = query({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, { token }) => {
    const u = await getUser(ctx, token);
    if (!u) return [];
    const lots = (await ctx.db.query("lots").collect()).filter((l) => l.status !== "sold" && l.filledQty < l.targetQty);
    const out = [];
    for (const l of lots) {
      const joined = await ctx.db
        .query("lotMembers")
        .withIndex("by_farmer", (q) => q.eq("farmerId", u._id))
        .filter((q) => q.eq(q.field("lotId"), l._id))
        .first();
      out.push({ ...(await lotView(ctx, l)), km: Math.round(distanceKm(u.lat, u.lng, l.pickupLat, l.pickupLng)), joined: !!joined });
    }
    return out.sort((a, b) => a.km - b.km);
  },
});

export const mine = query({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, { token }) => {
    const u = await getUser(ctx, token);
    if (!u) return [];
    const ms = await ctx.db.query("lotMembers").withIndex("by_farmer", (q) => q.eq("farmerId", u._id)).collect();
    const out = [];
    for (const m of ms) {
      const lot = await ctx.db.get(m.lotId);
      if (!lot) continue;
      const payment = await ctx.db
        .query("payments")
        .withIndex("by_lot", (q) => q.eq("lotId", lot._id))
        .filter((q) => q.eq(q.field("farmerId"), u._id))
        .first();
      out.push({ ...(await lotView(ctx, lot)), myQty: m.qty, payment });
    }
    return out.reverse();
  },
});

export const estimate = query({
  args: { token: v.optional(v.string()), lotId: v.id("lots"), qty: v.number() },
  handler: async (ctx, { lotId, qty }) => {
    const lot = await ctx.db.get(lotId);
    if (!lot) return null;
    return (await estNetPerQtl(ctx as any, lot, lot.buyerPrice)) * qty;
  },
});

export const join = mutation({
  args: { token: v.string(), lotId: v.id("lots"), qty: v.number() },
  handler: async (ctx, { token, lotId, qty }) => {
    const u = await requireUser(ctx, token, "farmer");
    const lot = await ctx.db.get(lotId);
    if (!lot || lot.status === "sold") throw new Error("Lot is closed");
    if (!(qty > 0)) throw new Error("Enter quantity");
    const existing = await ctx.db
      .query("lotMembers")
      .withIndex("by_farmer", (q) => q.eq("farmerId", u._id))
      .filter((q) => q.eq(q.field("lotId"), lotId))
      .first();
    if (existing) throw new Error("Already joined");
    await ctx.db.insert("lotMembers", { lotId, farmerId: u._id, qty });
    await ctx.db.patch(lotId, { filledQty: lot.filledQty + qty });
    await ctx.db.insert("payments", {
      lotId,
      farmerId: u._id,
      fpoId: lot.fpoId,
      amount: (await estNetPerQtl(ctx, lot, lot.buyerPrice)) * qty,
      status: "pending",
    });
  },
});

export const leave = mutation({
  args: { token: v.string(), lotId: v.id("lots") },
  handler: async (ctx, { token, lotId }) => {
    const u = await requireUser(ctx, token, "farmer");
    const lot = await ctx.db.get(lotId);
    if (!lot) throw new Error("Lot not found");
    // Once a truck is booked the FPO has committed transport for this quantity.
    if (lot.status === "truck" || lot.status === "sold") throw new Error("Truck already assigned — contact your FPO to withdraw");
    const member = await ctx.db
      .query("lotMembers")
      .withIndex("by_farmer", (q) => q.eq("farmerId", u._id))
      .filter((q) => q.eq(q.field("lotId"), lotId))
      .first();
    if (!member) return;
    await ctx.db.delete(member._id);
    await ctx.db.patch(lotId, { filledQty: Math.max(0, lot.filledQty - member.qty) });
    const pays = await ctx.db.query("payments").withIndex("by_lot", (q) => q.eq("lotId", lotId)).collect();
    for (const p of pays) if (p.farmerId === u._id && p.status === "pending") await ctx.db.delete(p._id);
  },
});

export const dispute = mutation({
  args: { token: v.string(), paymentId: v.id("payments") },
  handler: async (ctx, { token, paymentId }) => {
    const u = await requireUser(ctx, token, "farmer");
    const p = await ctx.db.get(paymentId);
    if (p?.farmerId === u._id) await ctx.db.patch(paymentId, { status: "disputed" });
  },
});

/* ---------- FPO ---------- */

async function requireFpo(ctx: any, token: string) {
  const u = await requireUser(ctx, token, "fpo");
  if (!u.fpoId) throw new Error("No FPO");
  return { user: u, fpoId: u.fpoId as Id<"fpos"> };
}

export const overview = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const { fpoId } = await requireFpo(ctx, token);
    const lots = await ctx.db.query("lots").withIndex("by_fpo", (q) => q.eq("fpoId", fpoId)).order("desc").collect();
    const payments = await ctx.db.query("payments").withIndex("by_fpo", (q) => q.eq("fpoId", fpoId)).collect();
    const farmers = (await ctx.db.query("users").collect()).filter((u) => u.role === "farmer" && u.fpoId === fpoId);
    const views = [];
    for (const l of lots) views.push(await lotView(ctx, l));
    return {
      farmers: farmers.length,
      openLots: lots.filter((l) => l.status !== "sold").length,
      quantity: lots.filter((l) => l.status !== "sold").reduce((s, l) => s + l.filledQty, 0),
      pending: payments.filter((p) => p.status !== "paid").reduce((s, p) => s + p.amount, 0),
      lots: views,
    };
  },
});

export const detail = query({
  args: { token: v.string(), lotId: v.id("lots") },
  handler: async (ctx, { token, lotId }) => {
    const { fpoId } = await requireFpo(ctx, token);
    const lot = await ctx.db.get(lotId);
    if (!lot || lot.fpoId !== fpoId) return null;
    const ms = await ctx.db.query("lotMembers").withIndex("by_lot", (q) => q.eq("lotId", lotId)).collect();
    const members = [];
    for (const m of ms) {
      const f = await ctx.db.get(m.farmerId);
      const payment = await ctx.db
        .query("payments")
        .withIndex("by_lot", (q) => q.eq("lotId", lotId))
        .filter((q) => q.eq(q.field("farmerId"), m.farmerId))
        .first();
      // Grade proof: the member's latest listing of this crop, with its geotagged photos.
      const listing = (await ctx.db.query("produce").withIndex("by_farmer", (q) => q.eq("farmerId", m.farmerId)).order("desc").collect())
        .find((p) => p.crop === lot.crop);
      members.push({
        id: m._id,
        label: `${firstName(f?.name ?? "")} · ${f?.village ?? ""}`,
        qty: m.qty,
        payment,
        claimedGrade: listing?.grade ?? null,
        photos: listing ? await photoViews(ctx, listing) : [],
      });
    }
    return { ...(await lotView(ctx, lot)), members };
  },
});

export const create = mutation({
  args: {
    token: v.string(),
    crop: v.string(),
    targetQty: v.number(),
    grade: v.string(),
    closesOn: v.string(),
    targetMandiId: v.id("mandis"),
    pickupLat: v.number(),
    pickupLng: v.number(),
    pickupName: v.string(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, { token, ...l }) => {
    const { fpoId } = await requireFpo(ctx, token);
    const last = await ctx.db.query("lots").order("desc").first();
    return ctx.db.insert("lots", { ...l, fpoId, code: (last?.code ?? 10) + 1, filledQty: 0, status: "open" });
  },
});

export const setBuyer = mutation({
  args: { token: v.string(), lotId: v.id("lots"), buyerName: v.string(), buyerPrice: v.number() },
  handler: async (ctx, { token, lotId, buyerName, buyerPrice }) => {
    const { fpoId } = await requireFpo(ctx, token);
    const lot = await ctx.db.get(lotId);
    if (!lot || lot.fpoId !== fpoId) throw new Error("Not your lot");
    await ctx.db.patch(lotId, { buyerName, buyerPrice, status: lot.status === "open" ? "buyer" : lot.status });
    const net = await estNetPerQtl(ctx, { ...lot, buyerPrice }, buyerPrice);
    for (const m of await ctx.db.query("lotMembers").withIndex("by_lot", (q) => q.eq("lotId", lotId)).collect()) {
      const p = await ctx.db
        .query("payments")
        .withIndex("by_lot", (q) => q.eq("lotId", lotId))
        .filter((q) => q.eq(q.field("farmerId"), m.farmerId))
        .first();
      if (p && p.status === "pending") await ctx.db.patch(p._id, { amount: net * m.qty });
    }
  },
});

export const assignTruck = mutation({
  args: { token: v.string(), lotId: v.id("lots"), number: v.string(), driverName: v.string(), driverPhone: v.string(), pickupAt: v.string() },
  handler: async (ctx, { token, lotId, ...t }) => {
    const { fpoId } = await requireFpo(ctx, token);
    const lot = await ctx.db.get(lotId);
    if (!lot || lot.fpoId !== fpoId) throw new Error("Not your lot");
    const old = await ctx.db.query("trucks").withIndex("by_lot", (q) => q.eq("lotId", lotId)).first();
    if (old) await ctx.db.patch(old._id, t);
    else await ctx.db.insert("trucks", { lotId, ...t });
    await ctx.db.patch(lotId, { status: "truck" });
  },
});

export const payments = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const { fpoId } = await requireFpo(ctx, token);
    const ps = await ctx.db.query("payments").withIndex("by_fpo", (q) => q.eq("fpoId", fpoId)).order("desc").collect();
    const out = [];
    for (const p of ps) {
      const f = await ctx.db.get(p.farmerId);
      const lot = await ctx.db.get(p.lotId);
      out.push({ ...p, farmer: f?.name ?? "", lotCode: lot?.code ?? 0 });
    }
    return out;
  },
});

export const markPaid = mutation({
  args: { token: v.string(), paymentId: v.id("payments"), method: v.string(), reference: v.string() },
  handler: async (ctx, { token, paymentId, method, reference }) => {
    const { fpoId } = await requireFpo(ctx, token);
    const p = await ctx.db.get(paymentId);
    if (!p || p.fpoId !== fpoId) throw new Error("Not found");
    await ctx.db.patch(paymentId, { status: "paid", method, reference, paidAt: Date.now() });
    const all = await ctx.db.query("payments").withIndex("by_lot", (q) => q.eq("lotId", p.lotId)).collect();
    if (all.every((x) => x._id === paymentId || x.status === "paid")) await ctx.db.patch(p.lotId, { status: "sold" });
  },
});

export const farmers = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const { fpoId } = await requireFpo(ctx, token);
    const fs = (await ctx.db.query("users").collect()).filter((u) => u.role === "farmer" && u.fpoId === fpoId);
    const out = [];
    for (const f of fs) {
      const produce = await ctx.db.query("produce").withIndex("by_farmer", (q) => q.eq("farmerId", f._id)).collect();
      const lots = await ctx.db.query("lotMembers").withIndex("by_farmer", (q) => q.eq("farmerId", f._id)).collect();
      out.push({ id: f._id, name: f.name, village: f.village, lang: f.lang, produce: produce.map((p) => `${p.crop} ${p.qty}`), lots: lots.length });
    }
    return out;
  },
});
