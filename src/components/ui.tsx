import { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Badge, Combobox } from "@cloudflare/kumo";
import { useCrops } from "../lib/crops";

/** Small uppercase label used across the wireframes ("PHONE NUMBER", "PAYMENT", …). */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-xs font-semibold uppercase tracking-wider text-kumo-subtle">{children}</p>;
}

export function PageHeader({ title, sub, right }: { title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-kumo-default">{title}</h1>
        {sub && <p className="text-sm text-kumo-subtle">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Row({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <span className="shrink-0 text-kumo-subtle">{label}</span>
      <span className="text-right font-semibold text-kumo-default">{value}</span>
    </div>
  );
}

const BADGE: Record<string, any> = {
  open: "neutral", buyer: "orange", truck: "blue", sold: "success",
  pending: "warning", paid: "success", disputed: "error",
};
export function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const label = ["pending", "paid", "disputed"].includes(status) ? t(status) : t(`status_${status}`);
  return <Badge variant={BADGE[status] ?? "secondary"}>{label}</Badge>;
}

type CropItem = { value: string; label: string; english: string; mandis: number };

/** Searchable list of every crop with a live mandi price today (search in any language). */
export function CropPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const { t } = useTranslation();
  const { crops, label } = useCrops();
  const items: CropItem[] = crops.map((c) => ({ value: c.key, label: label(c.key), english: c.name, mandis: c.mandis }));
  const selected = items.find((i) => i.value === value) ?? { value, label: label(value), english: value, mandis: 0 };
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-kumo-default">{t("crop")}</span>
      <Combobox
        value={selected}
        onValueChange={(v) => v && onChange((v as CropItem).value)}
        items={items}
        itemToStringLabel={(i: CropItem) => i.label}
        itemToStringValue={(i: CropItem) => `${i.label} ${i.english}`}
        isItemEqualToValue={(a: CropItem, b: CropItem) => a.value === b.value}
      >
        <Combobox.TriggerValue className="w-full" />
        <Combobox.Content>
          <Combobox.Input placeholder={t("searchCrop")} />
          <Combobox.Empty>{t("noPrice")}</Combobox.Empty>
          <Combobox.List>
            {(i: CropItem) => (
              <Combobox.Item key={i.value} value={i}>
                <span className="flex w-full justify-between gap-3">
                  <span>{i.label}{i.label !== i.english && <span className="text-kumo-subtle"> · {i.english}</span>}</span>
                  <span className="text-xs text-kumo-subtle">{i.mandis}</span>
                </span>
              </Combobox.Item>
            )}
          </Combobox.List>
        </Combobox.Content>
      </Combobox>
    </div>
  );
}
