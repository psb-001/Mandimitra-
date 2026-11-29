import LocationStatus from "../components/LocationStatus";
import { useLocationPermission } from "../lib/useLocation";
import { ChangeEvent, FormEvent, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "convex/react";
import { useTranslation } from "react-i18next";
import { Banner, Button, Input, LayerCard, Loader, Tabs } from "@cloudflare/kumo";
import { ArrowLeft, Camera, Images, X } from "@phosphor-icons/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { useSession, useToken } from "../lib/session";
import { errMsg } from "../lib/format";
import { readExif, shrink, uploadTo } from "../lib/photo";
import { checkPhoto } from "../../convex/lib/photoCheck";
import { CropPicker } from "../components/ui";
import { VerdictBadge } from "../components/PhotoProof";

type Shot = {
  preview: string;
  storageId: Id<"_storage">;
  deviceLat: number;
  deviceLng: number;
  accuracyM?: number;
  exifLat?: number;
  exifLng?: number;
  takenAt?: number;
  source: "camera" | "gallery";
};

const MAX_PHOTOS = 3;

/** M6 · Add Produce — claimed grade must come with geotagged photo proof. */
export default function AddProduce() {
  const { t } = useTranslation();
  const token = useToken();
  const { me } = useSession();
  const nav = useNavigate();
  const add = useMutation(api.produce.add);
  const uploadUrl = useMutation(api.produce.uploadUrl);
  const [crop, setCrop] = useState("onion");
  const [qty, setQty] = useState("10");
  const [grade, setGrade] = useState("A");
  const [readyDate, setReadyDate] = useState(new Date().toISOString().slice(0, 10));
  const [shots, setShots] = useState<Shot[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const loc = useLocationPermission();
  const [asking, setAsking] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  async function onPick(e: ChangeEvent<HTMLInputElement>, source: Shot["source"]) {
    const files = [...(e.target.files ?? [])].slice(0, MAX_PHOTOS - shots.length);
    e.target.value = "";
    if (!files.length) return;
    setErr("");
    setBusy(true);
    try {
      // Location is mandatory: it ties the photo to where the farmer actually is.
      // Get it while photos are being shrunk and uploaded, all in parallel.
      const posP = loc.request().catch(() => {
        throw new Error(t("needLocation"));
      });
      posP.catch(() => {});
      const done = await Promise.all(files.map(async (file) => {
        const [exif, blob, url] = await Promise.all([readExif(file), shrink(file), uploadUrl({ token })]);
        return { exif, blob, storageId: (await uploadTo(url, blob)) as Id<"_storage"> };
      }));
      const pos = await posP;
      for (const { exif, blob, storageId } of done) {
        setShots((s) => [
          ...s,
          {
            preview: URL.createObjectURL(blob),
            storageId,
            deviceLat: pos.coords.latitude,
            deviceLng: pos.coords.longitude,
            accuracyM: Math.round(pos.coords.accuracy),
            exifLat: exif.lat,
            exifLng: exif.lng,
            takenAt: exif.takenAt,
            source,
          },
        ]);
      }
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!shots.length) return setErr(t("needPhoto"));
    try {
      await add({ token, crop, qty: Number(qty), grade, readyDate, photos: shots.map(({ preview, ...p }) => p) });
      nav("/");
    } catch (e) {
      setErr(errMsg(e));
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex items-center gap-2">
        <Button variant="ghost" shape="square" aria-label={t("back")} icon={<ArrowLeft size={22} />} onClick={() => nav(-1)} />
        <h1 className="text-2xl font-bold text-kumo-default">{t("addProduce")}</h1>
      </div>
      <CropPicker value={crop} onChange={setCrop} />
      <Input label={t("qty")} type="number" inputMode="decimal" min={1} max={1000} value={qty} onChange={(e) => setQty(e.target.value)} size="lg" required />
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-kumo-default">{t("grade")}</span>
        <Tabs value={grade} onValueChange={(v) => setGrade(v as string)} tabs={["A", "B", "C"].map((g) => ({ value: g, label: g }))} />
      </div>

      <LayerCard className="flex flex-col gap-3 p-4">
        <div>
          <p className="font-extrabold text-kumo-default">{t("photoProof", { grade })}</p>
          <p className="text-sm text-kumo-subtle">{t("photoProofSub")}</p>
        </div>
        <LocationStatus state={loc.state} accuracy={loc.accuracy} busy={asking}
          onAllow={async () => { setAsking(true); setErr(""); await loc.request().catch(() => {}); setAsking(false); }} />
        {shots.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {shots.map((s, i) => {
              const check = me ? checkPhoto(s, me, Date.now()) : null;
              return (
                <div key={s.storageId} className="flex w-24 flex-col gap-1">
                  <div className="relative size-24 overflow-hidden rounded-xl border-2 border-b-4 border-kumo-line">
                    <img src={s.preview} alt="" className="size-full object-cover" />
                    <button type="button" aria-label={t("remove")} onClick={() => setShots((x) => x.filter((_, j) => j !== i))}
                      className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-black/60 text-white">
                      <X size={14} weight="bold" />
                    </button>
                  </div>
                  {check && <VerdictBadge verdict={check.verdict} />}
                </div>
              );
            })}
          </div>
        )}
        {shots.length < MAX_PHOTOS && (
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="secondary" icon={<Camera weight="fill" />} disabled={busy || loc.state === "denied"} onClick={() => cameraRef.current?.click()} className="justify-center">
              {t("takePhoto")}
            </Button>
            <Button type="button" variant="secondary" icon={<Images weight="fill" />} disabled={busy || loc.state === "denied"} onClick={() => galleryRef.current?.click()} className="justify-center">
              {t("fromGallery")}
            </Button>
          </div>
        )}
        {busy && <div className="flex items-center gap-2 text-sm text-kumo-subtle"><Loader size="sm" /> {t("uploading")}</div>}
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onPick(e, "camera")} />
        <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={(e) => onPick(e, "gallery")} />
      </LayerCard>

      <Input label={t("readyDate")} type="date" value={readyDate} onChange={(e) => setReadyDate(e.target.value)} size="lg" />
      {err && <Banner variant="error" title={err} />}
      <Button type="submit" variant="primary" size="lg" disabled={busy || !shots.length} className="w-full justify-center">{t("save")}</Button>
    </form>
  );
}
