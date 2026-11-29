import CropAvatar from "../components/CropAvatar";
import Mascot, { MascotSays } from "../components/Mascot";
import { PhotoStrip } from "../components/PhotoProof";
import InstallApp from "../components/InstallApp";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { useTranslation } from "react-i18next";
import { Button, Empty, LayerCard } from "@cloudflare/kumo";
import { Microphone, Plus, ArrowRight, Trash, Plant, Truck } from "@phosphor-icons/react";
import { api } from "../../convex/_generated/api";
import { useSession, useToken } from "../lib/session";
import { useCrops } from "../lib/crops";
import { StatusBadge } from "../components/ui";
import LangSwitch from "../components/LangSwitch";

/** M3 · Farmer Home + Voice */
export default function Home() {
  const { t } = useTranslation();
  const { label: cropLabel } = useCrops();
  const token = useToken();
  const nav = useNavigate();
  const { me } = useSession();
  const update = useMutation(api.auth.updateSettings);
  const produce = useQuery(api.produce.mine, { token });
  const myLots = useQuery(api.lots.mine, { token });
  const remove = useMutation(api.produce.remove);
  const active = myLots?.filter((l) => l.payment?.status !== "paid") ?? [];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <div className="flex justify-end"><LangSwitch onChange={(lang) => update({ token, lang })} /></div>
        <MascotSays mood="wave" size={76}>
          <span className="block text-sm text-kumo-subtle">{t("hello")},</span>
          <span className="block text-2xl font-black text-[var(--duo-green)]">{me?.name.split(" ")[0]}!</span>
          <span className="block text-sm">{t("mascotHome")}</span>
        </MascotSays>
      </header>

      <LayerCard className="flex flex-col items-center gap-3 p-6 text-center">
        <Button variant="primary" shape="circle" aria-label={t("tapToTalk")} onClick={() => nav("/voice?start=1")}
          className="!size-28" icon={<Microphone size={48} weight="fill" />} />
        <p className="text-lg font-semibold text-kumo-default">{t("tapToTalk")}</p>
        <p className="text-sm text-kumo-subtle">{t("voiceHint")}</p>
      </LayerCard>

      {active.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-kumo-default">{t("myLots")}</h2>
          {active.map((l) => (
            <Link key={l._id} to="/lots?tab=mine">
              <LayerCard className="flex items-center justify-between p-4">
                <div>
                  <p className="font-semibold text-kumo-default">Lot #{l.code} · {cropLabel(l.crop)} · {l.myQty} {t("qtl")}</p>
                  {l.truck && <p className="flex items-center gap-1 text-sm text-kumo-subtle"><Truck /> {l.truck.number}</p>}
                </div>
                <StatusBadge status={l.status} />
              </LayerCard>
            </Link>
          ))}
        </section>
      )}

      <InstallApp />
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-kumo-default">{t("myProduce")}</h2>
          <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => nav("/produce/new")}>{t("add")}</Button>
        </div>
        {produce === undefined ? null : produce.length === 0 ? (
          <Empty size="sm" icon={<Mascot mood="think" size={64} />} title={t("mascotNoProduce")} />
        ) : (
          produce.map((p) => (
            <LayerCard key={p._id} className="flex items-center gap-3 p-4">
              <CropAvatar crop={p.crop} label={cropLabel(p.crop)} size={52} />
              <div className="min-w-0 flex-1">
                <p className="text-lg font-semibold text-kumo-default">{cropLabel(p.crop)} · {p.qty} {t("qtl")}</p>
                <p className="text-sm text-kumo-subtle">{t("grade")} {p.grade} · {t("readyDate")} {p.readyDate}</p>
                {!!p.photos?.length && <div className="mt-2"><PhotoStrip photos={p.photos} size={48} /></div>}
              </div>
              <Button variant="ghost" size="sm" onClick={() => nav(`/sell?crop=${p.crop}&qty=${p.qty}&grade=${p.grade}`)}>
                {t("sellBtn")} <ArrowRight />
              </Button>
              <Button variant="ghost" shape="square" size="sm" aria-label="Delete" icon={<Trash />} onClick={() => remove({ token, id: p._id })} />
            </LayerCard>
          ))
        )}
      </section>
    </div>
  );
}
