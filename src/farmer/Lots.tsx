import CropAvatar from "../components/CropAvatar";
import Mascot from "../components/Mascot";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { useTranslation } from "react-i18next";
import { Banner, Button, Dialog, Empty, Input, LayerCard, Loader, Meter, Tabs } from "@cloudflare/kumo";
import { Check, CurrencyInr, Handshake, Phone, Truck, UsersThree } from "@phosphor-icons/react";
import { api } from "../../convex/_generated/api";
import { useStableQuery } from "../lib/useStableQuery";
import { Doc, Id } from "../../convex/_generated/dataModel";
import { useSession, useToken } from "../lib/session";
import { useCrops } from "../lib/crops";
import { errMsg, rupee } from "../lib/format";
import { Eyebrow, Row, StatusBadge } from "../components/ui";
import MandiMap from "../components/MandiMap";

/** M8 · Nearby Lots + Join, and M5 · My Lot + Truck */
export default function Lots() {
  const { t } = useTranslation();
  const { label: cropLabel } = useCrops();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "mine" ? "mine" : "nearby";
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-kumo-default">{t("nearbyLots")}</h1>
      <Tabs
        tabs={[{ value: "nearby", label: t("nearby") }, { value: "mine", label: t("myLots") }]}
        value={tab}
        onValueChange={(v) => setParams(v === "mine" ? { tab: "mine" } : {})}
      />
      {tab === "nearby" ? <Nearby /> : <Mine />}
    </div>
  );
}

const STEPS = ["open", "buyer", "truck", "sold"];

/** Lot progress: joined/open → buyer found → truck assigned → paid. */
const STEP_ICON = [UsersThree, Handshake, Truck, CurrencyInr];

/** Lot progress as Duolingo-style path nodes: joined/open → buyer → truck → paid. */
function LotSteps({ status, first }: { status: string; first: string }) {
  const { t } = useTranslation();
  const at = STEPS.indexOf(status);
  return (
    <ol className="duo-steps grid grid-cols-4 text-center text-xs">
      {[first, "buyer", "truck", "paid"].map((s, i) => {
        const Icon = STEP_ICON[i];
        const state = i < at ? "done" : i === at ? "current" : "todo";
        return (
          <li key={s} className="duo-step flex flex-col items-center gap-1.5" data-state={state}>
            <span className="duo-node grid size-10 place-items-center rounded-full">
              {state === "done" ? <Check size={20} weight="bold" /> : <Icon size={20} weight="fill" />}
            </span>
            <span className={state === "todo" ? "font-bold text-kumo-subtle" : "font-extrabold text-kumo-default"}>{t(s)}</span>
          </li>
        );
      })}
    </ol>
  );
}

type LotView = NonNullable<ReturnType<typeof useQuery<typeof api.lots.nearby>>>[number];

/** What a farmer needs to know about a lot before (and after) joining. */
function LotFacts({ lot }: { lot: LotView }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1">
      <Row label={t("targetMandi")} value={lot.mandiName.replace(/ APMC$/, "")} />
      <Row label={t("pickup")} value={lot.pickupName} />
      <Row label={t("buyer")} value={lot.buyerName ? `${lot.buyerName}${lot.buyerPrice ? ` · ${rupee(lot.buyerPrice)}${t("perQtl")}` : ""}` : t("lookingBuyer")} />
      <Row label={t("truck")} value={lot.truck ? `${lot.truck.number} · ${lot.truck.pickupAt}` : t("notYet")} />
      <Row label={t("closes")} value={lot.closesOn} />
    </div>
  );
}

function Nearby() {
  const { t } = useTranslation();
  const { label: cropLabel } = useCrops();
  const token = useToken();
  const { me } = useSession();
  const nearby = useQuery(api.lots.nearby, { token });
  const [joining, setJoining] = useState<LotView | null>(null);
  const open = nearby?.filter((l) => !l.joined) ?? [];

  if (nearby === undefined) return <div className="flex justify-center py-12"><Loader /></div>;
  if (open.length === 0) return <Empty icon={<Mascot mood="think" size={72} />} title={t("empty")} />;
  return (
    <>
      {me && (
        <MandiMap height={180} pins={[{ lat: me.lat, lng: me.lng, label: t("you"), kind: "you" },
          ...open.map((l) => ({ lat: l.pickupLat, lng: l.pickupLng, label: `#${l.code}`, kind: "lot" as const }))]} />
      )}
      {open.map((l) => (
        <button key={l._id} className="text-left" onClick={() => setJoining(l)}>
          <LayerCard className="flex flex-col gap-2 p-4 hover:bg-kumo-elevated">
            <div className="flex justify-between">
              <p className="flex items-center gap-2 font-bold text-kumo-default"><CropAvatar crop={l.crop} label={cropLabel(l.crop)} size={36} />Lot #{l.code} · {cropLabel(l.crop)}</p>
              <span className="text-sm text-kumo-subtle">≈ {l.km} {t("km")}</span>
            </div>
            <Meter label={`${l.filledQty}/${l.targetQty} ${t("qtl")} · ${l.memberCount} ${t("farmers")} · ${t("closes")} ${l.closesOn}`}
              value={l.filledQty} max={l.targetQty} showValue={false} />
            <LotSteps status={l.status} first="openStep" />
          </LayerCard>
        </button>
      ))}
      <JoinDialog lot={joining} onClose={() => setJoining(null)} />
    </>
  );
}

function JoinDialog({ lot, onClose }: { lot: LotView | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { label: cropLabel } = useCrops();
  const token = useToken();
  const [qty, setQty] = useState("20");
  const [err, setErr] = useState("");
  const q = Math.max(1, Number(qty) || 1);
  const est = useStableQuery(api.lots.estimate, lot ? { token, lotId: lot._id as Id<"lots">, qty: q } : "skip");
  const join = useMutation(api.lots.join);

  return (
    <Dialog.Root open={!!lot} onOpenChange={(o) => !o && onClose()}>
      <Dialog className="flex flex-col gap-4 p-6">
        <Dialog.Title className="text-xl font-bold">{t("joinLot")} #{lot?.code} · {cropLabel(lot?.crop ?? "")}</Dialog.Title>
        {lot && (
          <LayerCard className="flex flex-col gap-3 bg-kumo-recessed p-4">
            <Meter label={`${lot.filledQty}/${lot.targetQty} ${t("qtl")} · ${lot.memberCount} ${t("farmers")}`}
              value={lot.filledQty} max={lot.targetQty} showValue={false} />
            <LotSteps status={lot.status} first="openStep" />
            <LotFacts lot={lot} />
          </LayerCard>
        )}
        <Input label={`${cropLabel(lot?.crop ?? "onion")} (${t("qtl")})`} type="number" value={qty} onChange={(e) => setQty(e.target.value)} />
        <Row label={t("estimate")} value={est == null ? "…" : `≈ ${rupee(est)}`} />
        <p className="text-xs text-kumo-subtle">{t("privacyNote")}</p>
        {err && <Banner variant="error" title={err} />}
        <Button variant="primary" size="lg" className="w-full justify-center" onClick={async () => {
          try { await join({ token, lotId: lot!._id, qty: q }); onClose(); } catch (e) { setErr(errMsg(e)); }
        }}>{t("confirmJoin")}</Button>
      </Dialog>
    </Dialog.Root>
  );
}

function Mine() {
  const { t } = useTranslation();
  const { label: cropLabel } = useCrops();
  const token = useToken();
  const mine = useQuery(api.lots.mine, { token });
  const dispute = useMutation(api.lots.dispute);
  const leave = useMutation(api.lots.leave);
  const [leaving, setLeaving] = useState<Id<"lots"> | null>(null);
  if (mine === undefined) return <div className="flex justify-center py-12"><Loader /></div>;
  if (mine.length === 0) return <Empty icon={<Mascot mood="think" size={72} />} title={t("mascotNoLots")} />;

  return (
    <div className="flex flex-col gap-6">
      {mine.map((l) => {
        return (
          <section key={l._id} className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-xl font-bold text-kumo-default"><CropAvatar crop={l.crop} label={cropLabel(l.crop)} size={40} />Lot #{l.code} · {cropLabel(l.crop)}</h2>
            <Meter label={`${l.filledQty} / ${l.targetQty} ${t("qtl")} ${t("filled")} · ${l.memberCount} ${t("farmers")}`}
              customValue={`${t("yourShare")} ${l.myQty} ${t("qtl")}`} value={l.filledQty} max={l.targetQty} />
            <LotSteps status={l.payment?.status === "paid" ? "sold" : l.status === "sold" ? "truck" : l.status} first="joinedStep" />
            <LayerCard className="p-4"><LotFacts lot={l as unknown as LotView} /></LayerCard>

            {l.truck && (
              <LayerCard className="flex flex-col gap-1 p-4">
                <Eyebrow>{t("truckByFpo")}</Eyebrow>
                <Row label={t("truckNo")} value={l.truck.number} />
                <Row label={t("driver")} value={l.truck.driverName} />
                <Row label={t("pickup")} value={l.truck.pickupAt} />
                <a href={`tel:${l.truck.driverPhone}`} className="mt-2">
                  <Button variant="primary" size="lg" className="w-full justify-center" icon={<Phone weight="fill" />}>{t("callDriver")}</Button>
                </a>
              </LayerCard>
            )}

            {l.payment && (
              <LayerCard className="flex flex-col gap-1 bg-kumo-recessed p-4">
                <Eyebrow>{t("payment")}</Eyebrow>
                <div className="flex items-center justify-between">
                  <p className="text-2xl font-bold text-kumo-default">{rupee(l.payment.amount)}</p>
                  <StatusBadge status={l.payment.status} />
                </div>
                <p className="text-sm text-kumo-subtle">
                  {l.payment.reference ? `${l.payment.method} · ${l.payment.reference}` : t("payNote")}
                </p>
                {l.payment.status === "paid" && (
                  <Button variant="secondary-destructive" size="sm" className="self-start" onClick={() => dispute({ token, paymentId: l.payment!._id })}>
                    {t("notReceived")}
                  </Button>
                )}
              </LayerCard>
            )}
            {l.status === "open" || l.status === "buyer" ? (
              <Button variant="secondary-destructive" className="self-start" onClick={() => setLeaving(l._id)}>{t("leaveLot")}</Button>
            ) : (
              l.status === "truck" && <p className="text-xs text-kumo-subtle">{t("leaveLocked")}</p>
            )}
          </section>
        );
      })}
      <Dialog.Root open={!!leaving} onOpenChange={(o) => !o && setLeaving(null)}>
        <Dialog className="flex flex-col gap-4 p-6">
          <Dialog.Title className="text-xl font-bold">{t("leaveLot")}?</Dialog.Title>
          <p className="text-sm text-kumo-subtle">{t("leaveConfirm")}</p>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1 justify-center" onClick={() => setLeaving(null)}>{t("cancel")}</Button>
            <Button variant="destructive" className="flex-1 justify-center" onClick={async () => {
              await leave({ token, lotId: leaving! });
              setLeaving(null);
            }}>{t("leaveLot")}</Button>
          </div>
        </Dialog>
      </Dialog.Root>
    </div>
  );
}
