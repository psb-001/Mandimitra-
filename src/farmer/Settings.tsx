import InstallApp from "../components/InstallApp";
import DemoSwitch from "../components/DemoSwitch";
import { useMutation } from "convex/react";
import { useTranslation } from "react-i18next";
import { Button, LayerCard, Switch } from "@cloudflare/kumo";
import { SignOut } from "@phosphor-icons/react";
import { api } from "../../convex/_generated/api";
import { useSession, useToken } from "../lib/session";
import LangSwitch from "../components/LangSwitch";
import { Row } from "../components/ui";

/** M9 · Profile & Settings */
export default function Settings() {
  const { t } = useTranslation();
  const token = useToken();
  const { me, logout } = useSession();
  const update = useMutation(api.auth.updateSettings);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-kumo-default">{t("profile")}</h1>
      <LayerCard className="p-4">
        <p className="text-lg font-bold text-kumo-default">{me?.name}</p>
        <Row label={t("phone")} value={`+91 ${me?.phone}`} />
        <Row label={t("village")} value={me?.village} />
        <Row label="FPO" value={me?.fpoName ?? "—"} />
      </LayerCard>
      <LayerCard className="flex items-center justify-between p-4">
        <span className="font-semibold text-kumo-default">{t("language")}</span>
        <LangSwitch onChange={(lang) => update({ token, lang })} />
      </LayerCard>
      <LayerCard className="p-4">
        <Switch label={t("consent")} checked={!!me?.locationConsent} onCheckedChange={(c) => update({ token, locationConsent: !!c })} />
      </LayerCard>
      <InstallApp />
      <LayerCard className="p-4"><DemoSwitch /></LayerCard>
      <Button variant="secondary-destructive" size="lg" icon={<SignOut />} onClick={logout} className="w-full justify-center">{t("logout")}</Button>
    </div>
  );
}
