import CropAvatar from "../components/CropAvatar";
import { useQuery } from "convex/react";
import { useTranslation } from "react-i18next";
import { Empty, LayerCard, Table } from "@cloudflare/kumo";
import { UsersThree } from "@phosphor-icons/react";
import { api } from "../../convex/_generated/api";
import { useToken } from "../lib/session";
import { useCrops } from "../lib/crops";
import { LANG_LABEL } from "../components/LangSwitch";
import { FpoHeader } from "./FpoShell";

/** D4 · Farmers */
export default function Farmers() {
  const { t } = useTranslation();
  const { label: cropLabel } = useCrops();
  const token = useToken();
  const list = useQuery(api.lots.farmers, { token });
  return (
    <>
      <FpoHeader title={t("farmers")} sub={list ? `${list.length} ${t("farmers")}` : undefined} />
      <LayerCard className="overflow-hidden p-0">
        {!list?.length ? <Empty icon={<UsersThree size={32} />} title={t("empty")} /> : (
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.Head>{t("name")}</Table.Head><Table.Head>{t("village")}</Table.Head><Table.Head>{t("language")}</Table.Head>
                <Table.Head>{t("myProduce")}</Table.Head><Table.Head>{t("lots")}</Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {list.map((f) => (
                <Table.Row key={f.id}>
                  <Table.Cell className="font-semibold">{f.name}</Table.Cell>
                  <Table.Cell>{f.village}</Table.Cell>
                  <Table.Cell>{LANG_LABEL[f.lang]}</Table.Cell>
                  <Table.Cell>
                    <div className="flex flex-wrap gap-2">
                      {f.produce.length ? f.produce.map((p) => {
                        const [c, q] = p.split(" ");
                        return <span key={p} className="flex items-center gap-1.5 rounded-xl border-2 border-kumo-line px-2 py-1 font-bold"><CropAvatar crop={c} label={cropLabel(c)} size={24} />{cropLabel(c)} {q} {t("qtl")}</span>;
                      }) : "—"}
                    </div>
                  </Table.Cell>
                  <Table.Cell>{f.lots}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        )}
      </LayerCard>
    </>
  );
}
