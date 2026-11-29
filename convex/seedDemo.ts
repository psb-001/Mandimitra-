import { internalMutation } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { hash, randomHex } from "./auth";
import { VILLAGES } from "./lib/villages";

// Extra demo farmers + group lots so the app can be tested from several accounts.
// Safe to run repeatedly: skips phones/lots that already exist. Password: mandi123
const FARMERS: [string, string, string, "en" | "hi" | "mr", [string, number][]][] = [
  ["Vijay Patil", "9000000005", "dindori", "mr", [["tomato", 12], ["pomegranate", 8]]],
  ["Anita Gaikwad", "9000000006", "sinnar", "mr", [["onion", 25], ["potato", 10]]],
  ["Rahul Deshmukh", "9000000007", "yeola", "hi", [["soybean", 30]]],
  ["Kavita More", "9000000008", "chandvad", "mr", [["onion", 18], ["bhindi-ladies-finger", 6]]],
  ["Suresh Wagh", "9000000009", "junnar", "en", [["tomato", 20], ["potato", 15]]],
  ["Pooja Thorat", "9000000010", "sangamner", "mr", [["pomegranate", 12]]],
  ["Ganesh Kadam", "9000000011", "rahuri", "hi", [["soybean", 22], ["onion", 10]]],
  ["Lata Bhosale", "9000000012", "ozar", "mr", [["bhindi-ladies-finger", 5], ["tomato", 9]]],
];

// [code, crop, target qty, pickup village, closes, members as [phone, qty]]
const LOTS: [number, string, number, string, string, [string, number][]][] = [
  [12, "onion", 120, "sinnar", "2026-12-03", [["9000000006", 25], ["9000000008", 18]]],
  [13, "tomato", 60, "dindori", "2026-12-02", [["9000000005", 12], ["9000000012", 9]]],
  [14, "pomegranate", 40, "sangamner", "2026-12-04", [["9000000010", 12]]],
  [15, "soybean", 80, "yeola", "2026-12-05", [["9000000007", 30], ["9000000011", 22]]],
  [16, "bhindi-ladies-finger", 25, "ozar", "2026-12-01", [["9000000012", 5]]],
];

export const demo = internalMutation({
  args: {},
  handler: async (ctx) => {
    const fpo = await ctx.db.query("fpos").first();
    if (!fpo) throw new Error("Run seed:all first");
    const ids: Record<string, Id<"users">> = {};
    for (const u of await ctx.db.query("users").collect()) ids[u.phone] = u._id;

    let users = 0;
    for (const [name, phone, vkey, lang, produce] of FARMERS) {
      if (ids[phone]) continue;
      const v = VILLAGES.find((x) => x.key === vkey)!;
      const salt = randomHex(8);
      ids[phone] = await ctx.db.insert("users", {
        name, phone, role: "farmer", village: v.name, lat: v.lat, lng: v.lng, lang, locationConsent: true, fpoId: fpo._id,
        salt, passwordHash: await hash("mandi123", salt),
      });
      for (const [crop, qty] of produce) await ctx.db.insert("produce", { farmerId: ids[phone], crop, qty, grade: "A", readyDate: "2026-12-01" });
      users++;
    }

    const codes = new Set((await ctx.db.query("lots").collect()).map((l) => l.code));
    let lots = 0;
    for (const [code, crop, targetQty, vkey, closesOn, members] of LOTS) {
      if (codes.has(code)) continue;
      // Target the mandi paying the highest modal price for this crop today.
      const best = (await ctx.db.query("prices").withIndex("by_crop", (q) => q.eq("crop", crop)).collect()).sort((a, b) => b.modalPrice - a.modalPrice)[0];
      if (!best) continue;
      const v = VILLAGES.find((x) => x.key === vkey)!;
      const filledQty = members.reduce((s, [, q]) => s + q, 0);
      const lotId = await ctx.db.insert("lots", {
        fpoId: fpo._id, code, crop, targetQty, filledQty, grade: "A", closesOn, targetMandiId: best.mandiId,
        pickupLat: v.lat, pickupLng: v.lng, pickupName: `${v.name} gram panchayat`, status: "open",
      });
      for (const [phone, qty] of members) {
        await ctx.db.insert("lotMembers", { lotId, farmerId: ids[phone], qty });
        await ctx.db.insert("payments", { lotId, farmerId: ids[phone], fpoId: fpo._id, amount: Math.round(qty * best.modalPrice * 0.9), status: "pending" });
      }
      lots++;
    }
    return `added ${users} farmers, ${lots} lots`;
  },
});
