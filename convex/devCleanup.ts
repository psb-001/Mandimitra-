import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

/** One-off: strip photos (and their stored files) from a farmer's listings, e.g. test uploads. */
export const removePhotos = internalMutation({
  args: { phone: v.string() },
  handler: async (ctx, { phone }) => {
    const users = await ctx.db.query("users").collect();
    const u = users.find((x) => (x as { phone?: string }).phone === phone);
    if (!u) return "no user";
    let n = 0;
    for (const p of await ctx.db.query("produce").collect()) {
      if (p.farmerId !== u._id || !p.photos?.length) continue;
      for (const ph of p.photos) await ctx.storage.delete(ph.storageId).catch(() => {});
      n += p.photos.length;
      await ctx.db.patch(p._id, { photos: [] });
    }
    return `removed ${n}`;
  },
});
