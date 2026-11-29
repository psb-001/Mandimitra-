import exifr from "exifr";

/** Live phone location; rejects if the farmer denies location access. */
export function currentLocation(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("no-geo"));
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });
}

/** GPS + capture time stored inside the photo itself (camera photos usually have it). */
export async function readExif(file: File): Promise<{ lat?: number; lng?: number; takenAt?: number }> {
  try {
    const gps = await exifr.gps(file).catch(() => null);
    const meta = await exifr.parse(file, ["DateTimeOriginal", "CreateDate"]).catch(() => null);
    const when: Date | undefined = meta?.DateTimeOriginal ?? meta?.CreateDate;
    return {
      lat: gps?.latitude,
      lng: gps?.longitude,
      takenAt: when instanceof Date && !isNaN(+when) ? +when : undefined,
    };
  } catch {
    return {};
  }
}

/** Downscale to ≤1280px JPEG so uploads are fast on rural networks (EXIF is read before this). */
export async function shrink(file: File, max = 1280): Promise<Blob> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.82));
}

export async function uploadTo(url: string, blob: Blob): Promise<string> {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": blob.type }, body: blob });
  if (!r.ok) throw new Error(`Upload failed (${r.status})`);
  return (await r.json()).storageId as string;
}
