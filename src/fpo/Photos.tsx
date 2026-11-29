import { useState } from "react";
import { useQuery } from "convex/react";
import { useTranslation } from "react-i18next";
import { Button, Empty, Loader, Tabs } from "@cloudflare/kumo";
import { MapPin, Phone } from "@phosphor-icons/react";
import { api } from "../../convex/_generated/api";
import { useToken } from "../lib/session";
import { useCrops } from "../lib/crops";
import CropAvatar from "../components/CropAvatar";
import Mascot from "../components/Mascot";
import { PhotoStrip, VerdictBadge } from "../components/PhotoProof";
import { FpoHeader } from "./FpoShell";

/** FPO · every member farmer's produce listing with its geotagged grade-proof photos. */
export default function Photos() {
  const { t } = useTranslation();
  const { label: cropLabel } = useCrops();
  const token = useToken();
  const rows = useQuery(api.produce.forFpo, { token });
  const [tab, setTab] = useState<"photos" | "all">("photos");
  if (!rows) return <div className="grid h-60 place-items-center"><Loader size="lg" /></div>;
  const shown = tab === "photos" ? rows.filter((r) => r.photos.length) : rows;

  return (
    <>
      <FpoHeader title={t("photosNav")} sub={t("photosSub", { n: shown.length })} />
      <div className="mb-5 max-w-sm">
        <Tabs value={tab} onValueChange={(v) => setTab(v as "photos" | "all")}
          tabs={[{ value: "photos", label: `${t("withPhotos")} (${rows.filter((r) => r.photos.length).length})` }, { value: "all", label: `${t("allListings")} (${rows.length})` }]} />
      </div>

      {shown.length === 0 ? (
        <Empty icon={<Mascot mood="think" size={80} />} title={t("noPhotos")} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {shown.map((r) => {
            const first = r.photos[0];
            return (
              <article key={r._id} className="photo-card flex flex-col gap-3 rounded-2xl border-2 border-b-4 border-kumo-line bg-white p-4">
                <div className="flex items-center gap-3">
                  <CropAvatar crop={r.crop} label={cropLabel(r.crop)} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-black text-kumo-default">{cropLabel(r.crop)} · {r.qty} {t("qtl")}</p>
                    <p className="text-sm font-bold text-kumo-subtle">{t("claimed")} {t("grade")} {r.grade} · {t("readyDate")} {r.readyDate}</p>
                  </div>
                  {first && <VerdictBadge verdict={first.verdict} />}
                </div>

                {first?.url ? (
                  <div className="overflow-hidden rounded-xl border-2 border-kumo-line bg-[var(--duo-polar)]">
                    <img src={first.url} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />
                  </div>
                ) : (
                  <div className="grid aspect-[4/3] place-items-center rounded-xl border-2 border-dashed border-kumo-line text-sm font-bold text-kumo-subtle">{t("noPhotos")}</div>
                )}
                {r.photos.length > 0 && <PhotoStrip photos={r.photos} size={52} />}

                <div className="flex items-center justify-between gap-3 rounded-xl bg-[var(--duo-polar)] px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate font-black text-kumo-default">{r.farmer.name}</p>
                    <p className="flex items-center gap-1 text-sm font-bold text-kumo-subtle">
                      <MapPin size={14} weight="fill" /> {r.farmer.village} · +91 {r.farmer.phone}
                    </p>
                  </div>
                  <a href={`tel:+91${r.farmer.phone}`}><Button variant="primary" size="sm" icon={<Phone weight="fill" />}>{t("call")}</Button></a>
                </div>
                {first && (
                  <p className="text-xs font-bold text-kumo-subtle">
                    {t("fromFarm", { km: first.fromFarmKm })} · {new Date(first.uploadedAt).toLocaleString()}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
