// Geotag checks for grade-proof photos. Shared by the server (authoritative) and the app (preview).
import { distanceKm } from "./pricing";

export type Verdict = "verified" | "no_photo_gps" | "mismatch" | "far_from_farm" | "old";

export const FARM_RADIUS_KM = 25; // phone must be near the farmer's village
export const EXIF_MATCH_KM = 2; // photo's own GPS must match the phone's
export const MAX_AGE_MS = 3 * 24 * 3600 * 1000;

export type PhotoGeo = {
  deviceLat: number;
  deviceLng: number;
  exifLat?: number;
  exifLng?: number;
  takenAt?: number;
};

export function checkPhoto(p: PhotoGeo, farm: { lat: number; lng: number }, now: number) {
  const fromFarm = distanceKm(p.deviceLat, p.deviceLng, farm.lat, farm.lng);
  const exifGap = p.exifLat != null && p.exifLng != null ? distanceKm(p.exifLat, p.exifLng, p.deviceLat, p.deviceLng) : null;
  let verdict: Verdict = "verified";
  if (exifGap !== null && exifGap > EXIF_MATCH_KM) verdict = "mismatch";
  else if (fromFarm > FARM_RADIUS_KM) verdict = "far_from_farm";
  else if (p.takenAt && now - p.takenAt > MAX_AGE_MS) verdict = "old";
  else if (exifGap === null) verdict = "no_photo_gps";
  return {
    verdict,
    fromFarmKm: Math.round(fromFarm * 10) / 10,
    exifGapKm: exifGap === null ? undefined : Math.round(exifGap * 10) / 10,
  };
}
