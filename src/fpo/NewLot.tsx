import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { useTranslation } from "react-i18next";
import { Banner, Button, Input, LayerCard, Radio, Select } from "@cloudflare/kumo";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { VILLAGES } from "../../convex/lib/villages";
import { useToken } from "../lib/session";
import { errMsg } from "../lib/format";
import { CropPicker } from "../components/ui";
import { FpoHeader } from "./FpoShell";

/** D2 · Create Lot */
export default function NewLot() {
  const { t } = useTranslation();
  const token = useToken();
  const nav = useNavigate();
  const mandis = useQuery(api.mandis.list);
  const create = useMutation(api.lots.create);
  const [crop, setCrop] = useState("onion");
  const [targetQty, setTargetQty] = useState("100");
  const [grade, setGrade] = useState("A");
  const [closesOn, setClosesOn] = useState(new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10));
  const [mandi, setMandi] = useState<string | null>(null);
  const [village, setVillage] = useState<string>(VILLAGES[0].key);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const mandiItems = Object.fromEntries((mandis ?? []).map((m) => [m._id, `${m.name} · ${m.district}`]));
  const villageItems = Object.fromEntries(VILLAGES.map((v) => [v.key, v.name]));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const v = VILLAGES.find((x) => x.key === village)!;
    try {
      const id = await create({
        token, crop, targetQty: Number(targetQty), grade, closesOn,
        targetMandiId: (mandi ?? mandis?.[0]?._id) as Id<"mandis">,
        pickupLat: v.lat, pickupLng: v.lng, pickupName: `${v.name} gram panchayat`, note: note || undefined,
      });
      nav(`/lots/${id}`);
    } catch (e) {
      setErr(errMsg(e));
    }
  }

  return (
    <>
      <FpoHeader title={t("newLot")} sub={`${t("lots")} · ${t("create")}`} />
      <form onSubmit={submit} className="max-w-2xl">
        <LayerCard className="flex flex-col gap-5 p-6">
          <CropPicker value={crop} onChange={setCrop} />
          <div className="grid grid-cols-2 gap-4">
            <Input label={`${t("target")} (${t("qtl")})`} type="number" value={targetQty} onChange={(e) => setTargetQty(e.target.value)} required />
            <Input label={t("closes")} type="date" value={closesOn} onChange={(e) => setClosesOn(e.target.value)} />
          </div>
          <Radio.Group legend={t("grade")} value={grade} onValueChange={(v) => setGrade(v as string)} orientation="horizontal">
            {["A", "B", "C"].map((g) => <Radio.Item key={g} value={g} label={g} />)}
          </Radio.Group>
          <div className="grid grid-cols-2 gap-4">
            <Select label={t("targetMandi")} placeholder="…" value={mandi ?? mandis?.[0]?._id ?? null} items={mandiItems} onValueChange={(v) => setMandi(v as string)} />
            <Select label={t("pickupPoint")} value={village} items={villageItems} onValueChange={(v) => v && setVillage(v as string)} />
          </div>
          <Input label={t("note")} value={note} onChange={(e) => setNote(e.target.value)} />
          {err && <Banner variant="error" title={err} />}
          <Button type="submit" variant="primary" size="lg" className="self-start">{t("create")}</Button>
        </LayerCard>
      </form>
    </>
  );
}
