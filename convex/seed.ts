import { internalMutation } from "./_generated/server";
import mandis from "../data/mandis.json";
import seedPrices from "../data/agmarknet_seed.json";
import { hash, randomHex } from "./auth";
import { VILLAGES } from "./lib/villages";

type Row = { market: string; crop: string; modalPrice: number; minPrice: number; maxPrice: number; date: string };

// Match "Lasalgaon(Niphad)" → lasalgaon using the part before "(".
function mandiKeyFor(market: string) {
  const base = market.toLowerCase().replace(/^apmc\s+/, "").split("(")[0].trim();
  return mandis.find((m) => m.aliases.some((a) => base === a || base.startsWith(a)))?.key;
}

// Run once: npx convex run seed:all
export const all = internalMutation({
  args: {},
  handler: async (ctx) => {
    if (await ctx.db.query("mandis").first()) return "already seeded";

    const ids: Record<string, any> = {};
    for (const m of mandis) {
      ids[m.key] = await ctx.db.insert("mandis", {
        key: m.key, name: m.name, district: m.district, lat: m.lat, lng: m.lng,
        commissionPct: m.commissionPct, labourPerQtl: m.labourPerQtl,
      });
    }

    // Average real records per (mandi, crop); skip junk values (< ₹100/qtl).
    const groups = new Map<string, Row[]>();
    for (const r of seedPrices as Row[]) {
      const key = mandiKeyFor(r.market);
      if (!key || r.modalPrice < 100) continue;
      const g = `${key}|${r.crop}`;
      groups.set(g, [...(groups.get(g) ?? []), r]);
    }
    const avg = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
    let priceCount = 0;
    for (const [g, rows] of groups) {
      const [key, crop] = g.split("|");
      await ctx.db.insert("prices", {
        mandiId: ids[key], crop,
        modalPrice: avg(rows.map((r) => r.modalPrice)),
        minPrice: Math.min(...rows.map((r) => r.minPrice)),
        maxPrice: Math.max(...rows.map((r) => r.maxPrice)),
        date: rows[0].date, source: "Agmarknet (data.gov.in)",
      });
      priceCount++;
    }

    // Demo accounts (password: mandi123)
    const fpoId = await ctx.db.insert("fpos", { name: "Niphad Kisan FPO", district: "Nashik" });
    const mk = async (name: string, phone: string, role: "farmer" | "fpo", vkey: string, lang: "en" | "hi" | "mr") => {
      const v = VILLAGES.find((x) => x.key === vkey)!;
      const salt = randomHex(8);
      return ctx.db.insert("users", {
        name, phone, role, village: v.name, lat: v.lat, lng: v.lng, lang, locationConsent: true, fpoId,
        salt, passwordHash: await hash("mandi123", salt),
      });
    };
    const manager = await mk("Sunita Pawar", "9000000001", "fpo", "niphad", "mr");
    await ctx.db.patch(fpoId, { managerId: manager });
    const ramesh = await mk("Ramesh Jadhav", "9000000002", "farmer", "pimpalgaon", "mr");
    const sanjay = await mk("Sanjay Shinde", "9000000003", "farmer", "ozar", "mr");
    const meena = await mk("Meena Kale", "9000000004", "farmer", "niphad", "hi");

    for (const [f, crop, qty] of [[ramesh, "onion", 20], [sanjay, "onion", 15], [meena, "tomato", 8]] as const) {
      await ctx.db.insert("produce", { farmerId: f, crop, qty, grade: "A", readyDate: "2026-12-01" });
    }

    const p = VILLAGES.find((x) => x.key === "pimpalgaon")!;
    const lot = await ctx.db.insert("lots", {
      fpoId, code: 11, crop: "onion", targetQty: 100, filledQty: 35, grade: "A", closesOn: "2026-12-02",
      targetMandiId: ids["pune"], pickupLat: p.lat, pickupLng: p.lng, pickupName: "Pimpalgaon gram panchayat",
      status: "open",
    });
    await ctx.db.insert("lotMembers", { lotId: lot, farmerId: sanjay, qty: 15 });
    await ctx.db.insert("lotMembers", { lotId: lot, farmerId: meena, qty: 20 });
    await ctx.db.insert("payments", { lotId: lot, farmerId: sanjay, fpoId, amount: 15 * 3600, status: "pending" });
    await ctx.db.insert("payments", { lotId: lot, farmerId: meena, fpoId, amount: 20 * 3600, status: "pending" });

    return `seeded ${mandis.length} mandis, ${priceCount} prices, 4 users, 1 lot`;
  },
});
