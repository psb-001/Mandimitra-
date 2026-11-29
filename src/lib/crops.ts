import { useQuery } from "convex/react";
import { useTranslation } from "react-i18next";
import { api } from "../../convex/_generated/api";
import { cropLocalName } from "../../convex/lib/crops";

/** All crops with live mandi prices + a label function in the current language. */
export function useCrops() {
  const { i18n } = useTranslation();
  const crops = useQuery(api.prices.crops) ?? [];
  const label = (key: string) => {
    const pretty = key.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());
    const raw = crops.find((c) => c.key === key)?.name;
    const name = raw && raw !== key ? raw : pretty;
    return cropLocalName(key, name, i18n.language);
  };
  return { crops, label };
}
