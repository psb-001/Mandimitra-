import { useTranslation } from "react-i18next";
import { Banner, Button } from "@cloudflare/kumo";
import { MapPin, MapPinSimple } from "@phosphor-icons/react";
import { GeoState } from "../lib/useLocation";

/** One-line location status with the right next step: allow, fix in settings, or all good. */
export default function LocationStatus({ state, accuracy, onAllow, busy }: { state: GeoState; accuracy?: number | null; onAllow: () => void; busy?: boolean }) {
  const { t } = useTranslation();
  if (state === "granted")
    return (
      <div className="flex items-center gap-2 rounded-xl border-2 border-[var(--duo-lime)] bg-[var(--duo-green-light)] px-3 py-2 text-sm font-extrabold text-[var(--duo-green-dark)]">
        <MapPin size={18} weight="fill" /> {t("locOn")}{accuracy ? ` · ±${accuracy} m` : ""}
      </div>
    );
  if (state === "denied")
    return <Banner variant="error" icon={<MapPinSimple weight="fill" />} title={t("locBlocked")} description={t("locBlockedHow")} />;
  if (state === "unsupported") return <Banner variant="error" title={t("locUnsupported")} />;
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[var(--duo-yellow)] bg-[var(--duo-yellow-light)] px-3 py-2">
      <span className="text-sm font-extrabold text-[#9a6b00]">{t("locNeeded")}</span>
      <Button size="sm" variant="primary" icon={<MapPin weight="fill" />} loading={busy} onClick={onAllow}>{t("locAllow")}</Button>
    </div>
  );
}
