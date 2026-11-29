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
