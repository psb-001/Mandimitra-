import Mascot from "../components/Mascot";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "convex/react";
import { useTranslation } from "react-i18next";
import { Button, Empty, Input, LayerCard, Loader, Tabs } from "@cloudflare/kumo";
import { ArrowLeft, Plus } from "@phosphor-icons/react";
import { api } from "../../convex/_generated/api";
import { useStableQuery } from "../lib/useStableQuery";
import { useSession, useToken } from "../lib/session";
import { useCrops } from "../lib/crops";
import { rupee } from "../lib/format";
import { Eyebrow } from "../components/ui";
import CropAvatar from "../components/CropAvatar";
import MandiMap, { Pin } from "../components/MandiMap";

const short = (n: string) => n.replace(" APMC", "");

/** M4 · Best Mandi + Map */
export default function BestMandi() {
  const { t } = useTranslation();
  const { label: cropLabel } = useCrops();
  const nav = useNavigate();
  const token = useToken();
  const { me } = useSession();
  const [params] = useSearchParams();
  const [crop, setCrop] = useState(params.get("crop") ?? "");
  const [qty, setQty] = useState(params.get("qty") ?? "20");
  const [grade, setGrade] = useState(params.get("grade") ?? "B");
  // Only the farmer's own listed crops (latest listing per crop).
  const produce = useQuery(api.produce.mine, { token });
  const mine = (produce ?? []).filter((p, i, all) => all.findIndex((x) => x.crop === p.crop) === i);
  const pick = (p: (typeof mine)[number]) => { setCrop(p.crop); setQty(String(p.qty)); setGrade(p.grade); };
  useEffect(() => {
    if (!produce?.length) return;
    const own = mine.find((p) => p.crop === crop);
    if (!own) pick(mine[0]);
    else if (!params.get("qty")) pick(own);
  }, [produce === undefined]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = Math.max(1, Number(qty) || 1);
  const isMine = mine.some((p) => p.crop === crop);
  const r = useStableQuery(api.mandis.rank, me && isMine ? { crop, qty: q, lat: me.lat, lng: me.lng, grade } : "skip");
  const lots = useQuery(api.lots.nearby, { token });
  const cropLots = lots?.filter((l) => l.crop === crop && !l.joined) ?? [];
  const best = r?.top[0];
  const [sort, setSort] = useState<"money" | "km">("money");
  // Rank number always reflects money-in-hand order, whichever sort is shown.
  const ranked = (r?.top ?? []).map((m, i) => ({ ...m, rank: i + 1 }));
  const others = (sort === "km" ? [...ranked].sort((a, b) => a.km - b.km) : ranked).filter((m) => m.rank !== 1);

  const pins: Pin[] = me
    ? [{ lat: me.lat, lng: me.lng, label: t("you"), kind: "you" },
       ...(r?.top ?? []).map((m, i) => ({ lat: m.lat, lng: m.lng, label: `${i + 1} · ${short(m.name)}`, kind: i === 0 ? ("best" as const) : ("mandi" as const) }))]
    : [];

  if (produce === undefined) return <div className="grid h-60 place-items-center"><Loader /></div>;
  if (produce.length === 0)
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-kumo-default">{t("mandis")}</h1>
        <Empty icon={<Mascot mood="think" size={80} />} title={t("mandisNeedProduce")}
          contents={<Button variant="primary" icon={<Plus />} onClick={() => nav("/produce/new")}>{t("addProduce")}</Button>} />
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" shape="square" aria-label={t("back")} icon={<ArrowLeft size={22} />} onClick={() => nav(-1)} />
        <h1 className="text-2xl font-bold text-kumo-default">{cropLabel(crop)} · {q} {t("qtl")}</h1>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-kumo-default">{t("myProduce")}</span>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {mine.map((p) => (
            <button key={p._id} type="button" onClick={() => pick(p)} data-active={p.crop === crop || undefined}
              className="crop-chip flex shrink-0 items-center gap-2 rounded-2xl border-2 border-b-4 border-kumo-line bg-white py-1.5 pr-3 pl-1.5 font-extrabold text-kumo-default">
              <CropAvatar crop={p.crop} label={cropLabel(p.crop)} size={34} />
              <span className="text-left leading-tight">{cropLabel(p.crop)}<span className="block text-xs text-kumo-subtle">{p.qty} {t("qtl")} · {p.grade}</span></span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-kumo-default">{t("qty")}</span>
        <Input aria-label={t("qty")} type="number" inputMode="decimal" min={1} value={qty} onChange={(e) => setQty(e.target.value)} size="sm" className="w-16 text-right" />
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-kumo-default">{t("grade")}</span>
        <Tabs value={grade} onValueChange={(v) => setGrade(v as string)} className="w-40"
          tabs={["A", "B", "C"].map((g) => ({ value: g, label: g }))} />
      </div>
      <p className="-mt-2 text-xs text-kumo-subtle">{t("gradeHint")}</p>

      {!isMine || r === undefined ? (
        <div className="grid h-40 place-items-center"><Loader /></div>
      ) : !best ? (
        <Empty icon={<Mascot mood="think" size={72} />} title={t("noPrice")} />
      ) : (
        <>
          <MandiMap pins={pins} />

          <LayerCard className="p-4 !ring-2 !ring-kumo-brand">
            <div className="flex items-center justify-between gap-2">
              <Eyebrow>1 · {t("bestForYou")}</Eyebrow>
              <Mascot mood="cheer" size={44} className="-mt-2 -mb-3" />
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <p className="text-xl font-bold text-kumo-default">{short(best.name)}</p>
              <p className="text-sm text-kumo-subtle">≈ {best.km} {t("km")}</p>
            </div>
            <div className="flex items-end justify-between">
              <p className="text-sm text-kumo-subtle">{rupee(best.modalPrice)}{t("perQtl")} − {rupee(best.costsPerQtl)} {t("costsShort")}</p>
              <p className="text-3xl font-bold text-kumo-default">{rupee(best.total)}</p>
            </div>
            {r.nearestTotal !== null && best.total > r.nearestTotal && (
              <p className="mt-2 text-sm font-semibold text-kumo-success">+{rupee(best.total - r.nearestTotal)} {t("extra")} ({short(r.nearestName ?? "")})</p>
            )}
          </LayerCard>

          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold text-kumo-default">{t("allMandis", { n: ranked.length })}</h2>
          </div>
          <Tabs value={sort} onValueChange={(v) => setSort(v as "money" | "km")}
            tabs={[{ value: "money", label: t("sortMoney") }, { value: "km", label: t("sortKm") }]} />

          {others.map((m) => (
            <LayerCard key={m.mandiId} className="flex items-center gap-3 px-4 py-3">
              <span className="w-6 shrink-0 text-sm text-kumo-subtle">{m.rank}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-kumo-default">{short(m.name)}</p>
                <p className="text-xs text-kumo-subtle">
                  {m.district} · ≈ {m.km} {t("km")} · {rupee(m.modalPrice)}{t("perQtl")} − {rupee(m.costsPerQtl)}
                </p>
              </div>
              <span className="shrink-0 font-bold text-kumo-default">{rupee(m.total)}</span>
            </LayerCard>
          ))}

          <p className="text-xs text-kumo-subtle">
            {t("source")}: Agmarknet, {best.date} · {short(best.name)} {t("todayRange")} {rupee(best.minPrice)}–{rupee(best.maxPrice)}{t("perQtl")} · {t("mayChange")}
          </p>

          {cropLots.length > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-lg bg-kumo-contrast p-4 text-kumo-base">
              <div>
                <p className="font-semibold">{t("lotNearby", { n: cropLots[0].memberCount, crop: cropLabel(crop) })}</p>
                <p className="text-sm opacity-80">{t("lotNearbySub")}</p>
              </div>
              <Button variant="secondary" onClick={() => nav("/lots")}>{t("joinLot")}</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
