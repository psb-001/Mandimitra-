import exifr from "exifr";

const getPos = (opts: PositionOptions) =>
  new Promise<GeolocationPosition>((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("no-geo"));
    navigator.geolocation.getCurrentPosition(resolve, reject, opts);
  });

/** Phone location; rejects if the farmer denies access. Accepts a fix up to 2 min old and
 *  falls back to network location if GPS is slow, so photos never wait long. */
export async function currentLocation(): Promise<GeolocationPosition> {
  try {
    return await getPos({ enableHighAccuracy: true, timeout: 6000, maximumAge: 120_000 });
  } catch (e) {
    if ((e as GeolocationPositionError)?.code === 1) throw e;
    return getPos({ enableHighAccuracy: false, timeout: 8000, maximumAge: 600_000 });
  }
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
export async function shrink(file: File, max = 1024): Promise<Blob> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.75));
}

export async function uploadTo(url: string, blob: Blob): Promise<string> {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": blob.type }, body: blob });
  if (!r.ok) throw new Error(`Upload failed (${r.status})`);
  return (await r.json()).storageId as string;
}
