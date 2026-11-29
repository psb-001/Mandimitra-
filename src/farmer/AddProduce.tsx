import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "convex/react";
import { useTranslation } from "react-i18next";
import { Banner, Button, Input, Tabs } from "@cloudflare/kumo";
import { ArrowLeft } from "@phosphor-icons/react";
import { api } from "../../convex/_generated/api";
import { useToken } from "../lib/session";
import { errMsg } from "../lib/format";
import { CropPicker } from "../components/ui";

/** M6 · Add Produce */
export default function AddProduce() {
  const { t } = useTranslation();
  const token = useToken();
  const nav = useNavigate();
  const add = useMutation(api.produce.add);
  const [crop, setCrop] = useState("onion");
  const [qty, setQty] = useState("10");
  const [grade, setGrade] = useState("A");
  const [readyDate, setReadyDate] = useState(new Date().toISOString().slice(0, 10));
  const [err, setErr] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await add({ token, crop, qty: Number(qty), grade, readyDate });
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
      <Input label={t("readyDate")} type="date" value={readyDate} onChange={(e) => setReadyDate(e.target.value)} size="lg" />
      {err && <Banner variant="error" title={err} />}
      <Button type="submit" variant="primary" size="lg" className="w-full justify-center">{t("save")}</Button>
    </form>
  );
}
