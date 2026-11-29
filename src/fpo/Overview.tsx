import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { useTranslation } from "react-i18next";
import { Button, Empty, Input, LayerCard, Loader, Meter, Table } from "@cloudflare/kumo";
import { Package } from "@phosphor-icons/react";
import { api } from "../../convex/_generated/api";
import { useSession, useToken } from "../lib/session";
import { useCrops } from "../lib/crops";
import { rupee } from "../lib/format";
import { Eyebrow, StatusBadge } from "../components/ui";
import MandiMap, { Pin } from "../components/MandiMap";
import { FpoHeader } from "./FpoShell";

/** D1 · FPO Dashboard */
export default function Overview() {
  const { t } = useTranslation();
  const { label: cropLabel } = useCrops();
  const token = useToken();
  const { me } = useSession();
  const o = useQuery(api.lots.overview, { token });
  const mandis = useQuery(api.mandis.list);
  if (!o) return <div className="grid h-60 place-items-center"><Loader size="lg" /></div>;

  const kpis = [
    { label: t("farmers"), value: o.farmers },
    { label: t("openLots"), value: o.openLots },
    { label: t("quantity"), value: `${o.quantity} ${t("qtl")}` },
  ];
  const needTruck = o.lots.find((l) => !l.truck && l.status !== "sold");
  const pins: Pin[] = [
    ...o.lots.filter((l) => l.status !== "sold").map((l) => ({ lat: l.pickupLat, lng: l.pickupLng, label: `#${l.code}`, kind: "lot" as const })),
    ...(mandis ?? []).filter((m) => o.lots.some((l) => l.targetMandiId === m._id)).map((m) => ({ lat: m.lat, lng: m.lng, label: m.name.replace(" APMC", ""), kind: "you" as const })),
  ];

  return (
    <>
      <FpoHeader title={me?.fpoName} sub={`${t("overview")} · ${new Date().toLocaleDateString(undefined, { day: "numeric", month: "short" })}`} />

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {kpis.map((k) => (
          <LayerCard key={k.label} className="p-4">
            <Eyebrow>{k.label}</Eyebrow>
            <p className="mt-1 text-3xl font-bold text-kumo-default">{k.value}</p>
          </LayerCard>
        ))}
        <div className="rounded-lg bg-kumo-contrast p-4 text-kumo-base">
          <p className="text-xs font-semibold uppercase tracking-wider opacity-70">{t("pendingPay")}</p>
          <p className="mt-1 text-3xl font-bold">{rupee(o.pending)}</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <LayerCard className="overflow-hidden p-0">
          <p className="border-b border-kumo-line px-4 py-3 font-bold text-kumo-default">{t("lots")}</p>
          {o.lots.length === 0 ? (
            <Empty icon={<Package size={32} />} title={t("empty")} />
          ) : (
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.Head>{t("lot")}</Table.Head><Table.Head>{t("crop")}</Table.Head><Table.Head className="capitalize">{t("filled")}</Table.Head>
                  <Table.Head>{t("targetMandi")}</Table.Head><Table.Head>{t("truck")}</Table.Head><Table.Head>{t("status")}</Table.Head>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {o.lots.map((l) => (
                  <Table.Row key={l._id}>
                    <Table.Cell><Link to={`/lots/${l._id}`} className="font-bold text-kumo-default underline">#{l.code}</Link></Table.Cell>
                    <Table.Cell>{cropLabel(l.crop)}</Table.Cell>
                    <Table.Cell className="w-48"><Meter label={`${l.filledQty}/${l.targetQty} ${t("qtl")}`} value={l.filledQty} max={l.targetQty} showValue={false} /></Table.Cell>
                    <Table.Cell>{l.mandiName.replace(" APMC", "")}</Table.Cell>
                    <Table.Cell>{l.truck ? l.truck.number : <Link to={`/lots/${l._id}`} className="font-semibold text-kumo-default underline">{t("assign")}</Link>}</Table.Cell>
                    <Table.Cell><StatusBadge status={l.status} /></Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          )}
        </LayerCard>

        <div className="flex flex-col gap-5">
          <LayerCard className="p-3">
            <div className="mb-2 px-1"><Eyebrow>{t("lotMap")}</Eyebrow></div>
            {pins.length > 0 && <MandiMap pins={pins} height={240} />}
          </LayerCard>
          {needTruck && <QuickTruck lotId={needTruck._id} code={needTruck.code} />}
        </div>
      </div>
    </>
  );
}

function QuickTruck({ lotId, code }: { lotId: any; code: number }) {
  const { t } = useTranslation();
  const { label: cropLabel } = useCrops();
  const token = useToken();
  const assign = useMutation(api.lots.assignTruck);
  const [number, setNumber] = useState("");
  const [driver, setDriver] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    await assign({ token, lotId, number, driverName: driver, driverPhone: phone, pickupAt: t("tomorrow7") }).finally(() => setBusy(false));
  }
  return (
    <LayerCard className="p-4">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <p className="font-bold text-kumo-default">{t("assignTruck")} · Lot #{code}</p>
        <Input aria-label={t("truckNo")} placeholder={t("truckNo")} value={number} onChange={(e) => setNumber(e.target.value.toUpperCase())} required />
        <div className="grid grid-cols-2 gap-2">
          <Input aria-label={t("driverName")} placeholder={t("driverName")} value={driver} onChange={(e) => setDriver(e.target.value)} required />
          <Input aria-label={t("driverPhone")} placeholder={t("driverPhone")} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        </div>
        <Button type="submit" variant="primary" loading={busy}>{t("assignNotify")}</Button>
      </form>
    </LayerCard>
  );
}
