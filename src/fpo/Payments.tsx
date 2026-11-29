import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useTranslation } from "react-i18next";
import { Banner, Button, Empty, Input, LayerCard, Select, Table, Tabs } from "@cloudflare/kumo";
import { CurrencyInr } from "@phosphor-icons/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { useToken } from "../lib/session";
import { errMsg, rupee } from "../lib/format";
import { StatusBadge } from "../components/ui";
import { FpoHeader } from "./FpoShell";

type Filter = "pending" | "paid" | "disputed" | "all";

/** D5 · Payments */
export default function Payments() {
  const { t } = useTranslation();
  const token = useToken();
  const list = useQuery(api.lots.payments, { token });
  const markPaid = useMutation(api.lots.markPaid);
  const [filter, setFilter] = useState<Filter>("pending");
  const [editing, setEditing] = useState<Id<"payments"> | null>(null);
  const [method, setMethod] = useState("UPI");
  const [ref, setRef] = useState("");
  const [err, setErr] = useState("");
  const count = (f: Filter) => list?.filter((p) => f === "all" || p.status === f).length ?? 0;
  const rows = list?.filter((p) => filter === "all" || p.status === filter) ?? [];

  return (
    <>
      <FpoHeader title={t("payments")} sub={`${t("pendingPay")}: ${rupee(list?.filter((p) => p.status !== "paid").reduce((s, p) => s + p.amount, 0) ?? 0)}`} />
      <div className="mb-4">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}
          tabs={(["pending", "paid", "disputed", "all"] as Filter[]).map((f) => ({ value: f, label: `${f === "all" ? t("all") : t(f)} (${count(f)})` }))} />
      </div>
      {err && <Banner variant="error" title={err} className="mb-4" />}
      <LayerCard className="overflow-hidden p-0">
        {rows.length === 0 ? <Empty icon={<CurrencyInr size={32} />} title={t("empty")} /> : (
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.Head>{t("farmer")}</Table.Head><Table.Head>{t("lot")}</Table.Head><Table.Head>{t("amount")}</Table.Head>
                <Table.Head>{t("status")}</Table.Head><Table.Head>{t("reference")}</Table.Head><Table.Head>{t("action")}</Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {rows.map((p) => (
                <Table.Row key={p._id}>
                  <Table.Cell className="font-semibold">{p.farmer}</Table.Cell>
                  <Table.Cell className="font-black text-[var(--duo-blue)]">#{p.lotCode}</Table.Cell>
                  <Table.Cell className="font-black text-[var(--duo-green-dark)]">{rupee(p.amount)}</Table.Cell>
                  <Table.Cell><StatusBadge status={p.status} /></Table.Cell>
                  <Table.Cell>{p.reference ? `${p.method} · ${p.reference}` : "—"}</Table.Cell>
                  <Table.Cell>
                    {p.status !== "paid" && (editing === p._id ? (
                      <form className="flex items-center gap-2" onSubmit={async (e) => {
                        e.preventDefault();
                        try { await markPaid({ token, paymentId: p._id, method, reference: ref }); setEditing(null); setRef(""); }
                        catch (x) { setErr(errMsg(x)); }
                      }}>
                        <Select aria-label={t("method")} size="sm" className="w-24" value={method} onValueChange={(v) => v && setMethod(v as string)}
                          items={{ UPI: "UPI", Cash: "Cash", Bank: "Bank" }} />
                        <Input aria-label={t("reference")} size="sm" className="w-36" placeholder={t("reference")} value={ref} onChange={(e) => setRef(e.target.value)} required autoFocus />
                        <Button type="submit" variant="primary" size="sm">{t("save")}</Button>
                      </form>
                    ) : (
                      <Button variant="primary" size="sm" onClick={() => setEditing(p._id)}>{t("markPaid")}</Button>
                    ))}
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        )}
      </LayerCard>
    </>
  );
}
