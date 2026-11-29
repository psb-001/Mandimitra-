// Shared, pure pricing logic. Imported by Convex functions and by the React app.

export const TRANSPORT_PER_KM_PER_QTL = 2.5; // ₹, declared default
export const LOT_TRANSPORT_SHARE = 0.6; // shared truck ≈ 40% cheaper per quintal

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export type MandiInput = {
  modalPrice: number;
  km: number;
  commissionPct: number;
  labourPerQtl: number;
};

export function netPrice({ modalPrice, km, commissionPct, labourPerQtl }: MandiInput, shared = false) {
  const transport = km * TRANSPORT_PER_KM_PER_QTL * (shared ? LOT_TRANSPORT_SHARE : 1);
  const commission = (modalPrice * commissionPct) / 100;
  const costs = Math.round(transport + commission + labourPerQtl);
  return { costsPerQtl: costs, netPerQtl: Math.round(modalPrice - costs) };
}

export type Grade = "A" | "B" | "C";

/**
 * Agmarknet gives min / modal / max per mandi; the spread is mostly quality.
 * A (best) sells between modal and max, B (average) at modal, C (poor) between min and modal.
 */
export function gradePrice(p: { minPrice: number; modalPrice: number; maxPrice: number }, grade: string = "B") {
  const lo = Math.min(p.minPrice || p.modalPrice, p.modalPrice);
  const hi = Math.max(p.maxPrice || p.modalPrice, p.modalPrice);
  if (grade === "A") return Math.round(p.modalPrice + (hi - p.modalPrice) / 2);
  if (grade === "C") return Math.round(lo + (p.modalPrice - lo) / 2);
  return p.modalPrice;
}
