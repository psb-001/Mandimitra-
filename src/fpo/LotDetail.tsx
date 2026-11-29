import { FormEvent, useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { useTranslation } from "react-i18next";
import { Banner, Button, Input, LayerCard, Loader, Meter, Table } from "@cloudflare/kumo";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { useToken } from "../lib/session";
import { useCrops } from "../lib/crops";
import { errMsg, rupee } from "../lib/format";
import { Row, StatusBadge } from "../components/ui";
import { FpoHeader } from "./FpoShell";
import { PhotoStrip, VerdictBadge } from "../components/PhotoProof";

/** D3 · Lot Detail */
export default function LotDetail() {
  const { t } = useTranslation();
  const { label: cropLabel } = useCrops();
  const token = useToken();
  const lotId = useParams().id as Id<"lots">;
  const lot = useQuery(api.lots.detail, { token, lotId });
  const setBuyer = useMutation(api.lots.setBuyer);
  const assignTruck = useMutation(api.lots.assignTruck);
  const markPaid = useMutation(api.lots.markPaid);

  const [buyerName, setBuyerName] = useState("");
  const [buyerPrice, setBuyerPrice] = useState("");
  const [truck, setTruck] = useState({ number: "", driverName: "", driverPhone: "", pickupAt: "" });
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");

  if (lot === undefined) return <div className="grid h-60 place-items-center"><Loader size="lg" /></div>;
  if (lot === null) return <p>Not found</p>;

  const run = (f: () => Promise<unknown>) => async (e?: FormEvent) => {
    e?.preventDefault();
    setErr("");
    try { await f(); } catch (x) { setErr(errMsg(x)); }
  };

  return (
    <>
      <FpoHeader title={`Lot #${lot.code} · ${cropLabel(lot.crop)}`} sub={`${t("lots")} · ${lot.pickupName} → ${lot.mandiName}`} />
      {err && <Banner variant="error" title={err} className="mb-4" />}

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-4">
            <div className="flex-1">
              <Meter label={`${lot.filledQty} / ${lot.targetQty} ${t("qtl")} ${t("filled")} · ${lot.members.length} ${t("farmers")} · ${t("closes")} ${lot.closesOn}`}
                value={lot.filledQty} max={lot.targetQty} showValue={false} />
            </div>
            <StatusBadge status={lot.status} />
          </div>
          <LayerCard className="overflow-hidden p-0">
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.Head>{t("farmer")}</Table.Head><Table.Head>{t("qty")}</Table.Head><Table.Head>{t("gradeProof")}</Table.Head><Table.Head>{t("amount")}</Table.Head>
                  <Table.Head>{t("reference")}</Table.Head><Table.Head>{t("action")}</Table.Head>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {lot.members.map((m) => (
                  <Table.Row key={m.id}>
                    <Table.Cell className="font-semibold">{m.label}</Table.Cell>
                    <Table.Cell>{m.qty} {t("qtl")}</Table.Cell>
                    <Table.Cell>
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-kumo-subtle">{t("claimed")} {m.claimedGrade ?? "—"}</span>
                          {m.photos[0] && <VerdictBadge verdict={m.photos[0].verdict} />}
                        </div>
                        <PhotoStrip photos={m.photos} size={44} />
                      </div>
                    </Table.Cell>
                    <Table.Cell>{m.payment ? rupee(m.payment.amount) : "—"}</Table.Cell>
                    <Table.Cell>
                      {m.payment?.status === "paid" ? m.payment.reference : m.payment && (
                        <Input aria-label={t("reference")} size="sm" placeholder="UPI ref" className="w-32"
                          value={refs[m.payment._id] ?? ""} onChange={(e) => setRefs({ ...refs, [m.payment!._id]: e.target.value })} />
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      {m.payment?.status === "paid" ? <StatusBadge status="paid" /> : m.payment && (
                        <Button size="sm" variant="primary" disabled={!refs[m.payment._id]}
                          onClick={run(() => markPaid({ token, paymentId: m.payment!._id, method: "UPI", reference: refs[m.payment!._id] }))}>
                          {t("markPaid")}
                        </Button>
                      )}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          </LayerCard>
        </div>

        <div className="flex flex-col gap-4">
          <LayerCard className="p-4">
            <form className="flex flex-col gap-3" onSubmit={run(() => setBuyer({ token, lotId, buyerName, buyerPrice: Number(buyerPrice) }))}>
              <p className="font-bold text-kumo-default">{t("buyerOffer")}</p>
              {lot.buyerName && (<><Row label={t("buyer")} value={lot.buyerName} /><Row label={t("price")} value={`${rupee(lot.buyerPrice ?? 0)} / ${t("qtl")}`} /></>)}
              <Input label={t("buyer")} value={buyerName} onChange={(e) => setBuyerName(e.target.value)} required placeholder="Shree Traders, Lasalgaon" />
              <Input label={t("buyerPrice")} type="number" value={buyerPrice} onChange={(e) => setBuyerPrice(e.target.value)} required />
              <Button type="submit" variant="outline">{lot.buyerName ? t("updateOffer") : t("setBuyer")}</Button>
            </form>
          </LayerCard>

          {lot.truck ? (
            <div className="rounded-lg bg-kumo-contrast p-4 text-kumo-base">
              <p className="mb-2 font-bold">{t("truck")}</p>
              {[[t("truckNo"), lot.truck.number], [t("driver"), `${lot.truck.driverName} · ${lot.truck.driverPhone}`], [t("pickup"), lot.truck.pickupAt]].map(([k, v]) => (
                <div key={k} className="flex justify-between py-0.5 text-sm"><span className="opacity-70">{k}</span><span className="font-semibold">{v}</span></div>
              ))}
            </div>
          ) : (
            <LayerCard className="p-4">
              <form className="flex flex-col gap-3" onSubmit={run(() => assignTruck({ token, lotId, ...truck }))}>
                <p className="font-bold text-kumo-default">{t("assignTruck")}</p>
                <Input label={t("truckNo")} value={truck.number} onChange={(e) => setTruck({ ...truck, number: e.target.value.toUpperCase() })} required placeholder="MH 15 AB 1234" />
                <Input label={t("driverName")} value={truck.driverName} onChange={(e) => setTruck({ ...truck, driverName: e.target.value })} required />
                <Input label={t("driverPhone")} type="tel" value={truck.driverPhone} onChange={(e) => setTruck({ ...truck, driverPhone: e.target.value })} required />
                <Input label={t("pickupAt")} value={truck.pickupAt} onChange={(e) => setTruck({ ...truck, pickupAt: e.target.value })} required placeholder="3 Dec · 9:00 AM" />
                <Button type="submit" variant="primary">{t("assignNotify")}</Button>
              </form>
            </LayerCard>
          )}
        </div>
      </div>
    </>
  );
}
