import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const role = v.union(v.literal("farmer"), v.literal("fpo"));
export const lang = v.union(v.literal("en"), v.literal("hi"), v.literal("mr"));

export default defineSchema({
  users: defineTable({
    name: v.string(),
    phone: v.string(),
    passwordHash: v.string(),
    salt: v.string(),
    role,
    village: v.string(),
    lat: v.number(),
    lng: v.number(),
    lang,
    locationConsent: v.boolean(),
    fpoId: v.optional(v.id("fpos")),
  }).index("by_phone", ["phone"]),

  sessions: defineTable({ userId: v.id("users"), token: v.string() }).index("by_token", ["token"]),

  fpos: defineTable({ name: v.string(), district: v.string(), managerId: v.optional(v.id("users")) }),

  mandis: defineTable({
    key: v.string(),
    name: v.string(),
    district: v.string(),
    lat: v.number(),
    lng: v.number(),
    commissionPct: v.number(),
    labourPerQtl: v.number(),
  }).index("by_key", ["key"]),

  prices: defineTable({
    mandiId: v.id("mandis"),
    crop: v.string(), // stable key, see convex/lib/crops.ts
    commodity: v.optional(v.string()), // Agmarknet display name
    minPrice: v.number(),
    maxPrice: v.number(),
    modalPrice: v.number(),
    date: v.string(),
    source: v.string(),
  })
    .index("by_crop", ["crop"])
    .index("by_mandi_crop", ["mandiId", "crop"]),

  // Market-name → coordinates lookups (OpenStreetMap), cached so each market is geocoded once.
  geocache: defineTable({ key: v.string(), lat: v.optional(v.number()), lng: v.optional(v.number()) }).index("by_key", ["key"]),

  // Last live-refresh status, shown in the UI.
  meta: defineTable({ key: v.string(), value: v.string(), at: v.number() }).index("by_key", ["key"]),

  produce: defineTable({
    farmerId: v.id("users"),
    crop: v.string(),
    qty: v.number(),
    grade: v.string(),
    readyDate: v.string(),
    // Geotagged photo proof of the claimed grade (see convex/produce.ts).
    photos: v.optional(
      v.array(
        v.object({
          storageId: v.id("_storage"),
          deviceLat: v.number(),
          deviceLng: v.number(),
          accuracyM: v.optional(v.number()),
          exifLat: v.optional(v.number()),
          exifLng: v.optional(v.number()),
          takenAt: v.optional(v.number()),
          source: v.union(v.literal("camera"), v.literal("gallery")),
          uploadedAt: v.number(),
          verdict: v.string(),
          fromFarmKm: v.number(),
          exifGapKm: v.optional(v.number()),
        }),
      ),
    ),
  }).index("by_farmer", ["farmerId"]),

  lots: defineTable({
    fpoId: v.id("fpos"),
    code: v.number(),
    crop: v.string(),
    targetQty: v.number(),
    filledQty: v.number(),
    grade: v.string(),
    closesOn: v.string(),
    targetMandiId: v.id("mandis"),
    pickupLat: v.number(),
    pickupLng: v.number(),
    pickupName: v.string(),
    note: v.optional(v.string()),
    status: v.union(v.literal("open"), v.literal("buyer"), v.literal("truck"), v.literal("sold")),
    buyerName: v.optional(v.string()),
    buyerPrice: v.optional(v.number()),
  })
    .index("by_crop", ["crop"])
    .index("by_fpo", ["fpoId"]),

  lotMembers: defineTable({ lotId: v.id("lots"), farmerId: v.id("users"), qty: v.number() })
    .index("by_lot", ["lotId"])
    .index("by_farmer", ["farmerId"]),

  trucks: defineTable({
    lotId: v.id("lots"),
    number: v.string(),
    driverName: v.string(),
    driverPhone: v.string(),
    pickupAt: v.string(),
  }).index("by_lot", ["lotId"]),

  payments: defineTable({
    lotId: v.id("lots"),
    farmerId: v.id("users"),
    fpoId: v.id("fpos"),
    amount: v.number(),
    status: v.union(v.literal("pending"), v.literal("paid"), v.literal("disputed")),
    method: v.optional(v.string()),
    reference: v.optional(v.string()),
    paidAt: v.optional(v.number()),
  })
    .index("by_lot", ["lotId"])
    .index("by_farmer", ["farmerId"])
    .index("by_fpo", ["fpoId"]),
});
