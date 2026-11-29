import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge, Dialog } from "@cloudflare/kumo";
import { MapPin } from "@phosphor-icons/react";

export type ShownPhoto = {
  url: string | null;
  verdict: string;
  fromFarmKm: number;
  exifGapKm?: number;
  deviceLat: number;
  deviceLng: number;
  takenAt?: number;
  uploadedAt?: number;
  source: "camera" | "gallery";
};

const VARIANT: Record<string, any> = {
  verified: "green",
  no_photo_gps: "blue",
  old: "orange",
  far_from_farm: "red",
  mismatch: "red",
};

export function VerdictBadge({ verdict }: { verdict: string }) {
  const { t } = useTranslation();
  return <Badge variant={VARIANT[verdict] ?? "secondary"}>{t(`verdict_${verdict}`)}</Badge>;
}

/** Thumbnails with the geotag verdict; tap to open full size with where/when details. */
export function PhotoStrip({ photos, size = 64 }: { photos: ShownPhoto[]; size?: number }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<ShownPhoto | null>(null);
  if (!photos.length) return <span className="text-xs text-kumo-subtle">{t("noPhotos")}</span>;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {photos.map((p, i) => (
          <button key={i} type="button" onClick={() => setOpen(p)} className="relative overflow-hidden rounded-xl border-2 border-b-4 border-kumo-line"
            style={{ width: size, height: size }} aria-label={t("viewPhoto")}>
            {p.url && <img src={p.url} alt="" className="size-full object-cover" loading="lazy" />}
            <span className={`absolute right-1 bottom-1 size-3 rounded-full ring-2 ring-white ${p.verdict === "verified" ? "bg-[var(--duo-green)]" : p.verdict === "no_photo_gps" ? "bg-[var(--duo-blue)]" : p.verdict === "old" ? "bg-[var(--duo-orange)]" : "bg-[var(--duo-red)]"}`} />
          </button>
        ))}
      </div>
      <Dialog.Root open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <Dialog className="flex flex-col gap-3 p-4">
          <Dialog.Title className="flex items-center justify-between gap-2 text-lg font-bold">
            {t("gradeProof")} {open && <VerdictBadge verdict={open.verdict} />}
          </Dialog.Title>
          {open?.url && <img src={open.url} alt="" className="max-h-[60vh] w-full rounded-xl object-contain" />}
          {open && (
            <div className="flex flex-col gap-1 text-sm">
              <p>{t("fromFarm", { km: open.fromFarmKm })}</p>
              {open.exifGapKm !== undefined && <p className="text-kumo-subtle">{t("exifGap", { km: open.exifGapKm })}</p>}
              <p className="text-kumo-subtle">
                {open.source === "camera" ? t("takePhoto") : t("fromGallery")}
                {open.takenAt ? ` · ${t("takenOn")} ${new Date(open.takenAt).toLocaleString()}` : ""}
                {open.uploadedAt ? ` · ${t("uploadedOn")} ${new Date(open.uploadedAt).toLocaleString()}` : ""}
              </p>
              <a className="mt-1 inline-flex items-center gap-1 font-bold text-[var(--duo-blue)]" target="_blank" rel="noreferrer"
                href={`https://www.openstreetmap.org/?mlat=${open.deviceLat}&mlon=${open.deviceLng}#map=15/${open.deviceLat}/${open.deviceLng}`}>
                <MapPin weight="fill" /> {open.deviceLat.toFixed(4)}, {open.deviceLng.toFixed(4)}
              </a>
            </div>
          )}
        </Dialog>
      </Dialog.Root>
    </>
  );
}
