import Mascot from "../components/Mascot";
import DemoSwitch from "../components/DemoSwitch";
import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "convex/react";
import { useTranslation } from "react-i18next";
import { Banner, Button, Checkbox, Input, Radio, Select } from "@cloudflare/kumo";
import { WarningCircle } from "@phosphor-icons/react";
import { api } from "../../convex/_generated/api";
import { VILLAGES } from "../../convex/lib/villages";
import { useSession } from "../lib/session";
import { errMsg } from "../lib/format";
import { Lang } from "../i18n";
import LangSwitch from "../components/LangSwitch";

const villageItems = Object.fromEntries(VILLAGES.map((v) => [v.key, `${v.name}, ${v.district}`]));

/** M1 · Login and M2 · Register (also used as D0 on desktop, centered). */
export default function Auth({ mode }: { mode: "login" | "register" }) {
  const { t, i18n } = useTranslation();
  const nav = useNavigate();
  const { setToken } = useSession();
  const login = useMutation(api.auth.login);
  const register = useMutation(api.auth.register);

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"farmer" | "fpo">("farmer");
  const [village, setVillage] = useState<string>(VILLAGES[0].key);
  const [fpoName, setFpoName] = useState("");
  const [consent, setConsent] = useState(true);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      if (mode === "login") {
        setToken(await login({ phone, password }));
      } else {
        const v = VILLAGES.find((x) => x.key === village)!;
        setToken(await register({
          name, phone, password, role, village: v.name, lat: v.lat, lng: v.lng,
          lang: i18n.language as Lang, locationConsent: consent, fpoName: role === "fpo" ? fpoName : undefined,
        }));
      }
      nav("/");
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-full bg-kumo-canvas md:grid md:place-items-center md:py-10">
      <form onSubmit={submit} className="mx-auto flex w-full max-w-sm flex-col gap-5 px-6 py-10 md:rounded-xl md:bg-kumo-base md:p-10 md:ring md:ring-kumo-line">
        <div className="flex items-center justify-between">
          <Mascot mood="wave" size={64} />
          <LangSwitch />
        </div>

        <div>
          <h1 className="text-3xl font-bold text-kumo-default">{mode === "login" ? t("appName") : t("register")}</h1>
          {mode === "login" && <p className="mt-1 text-kumo-subtle">{t("loginSub")}</p>}
        </div>

        {mode === "register" && (
          <>
            <Radio.Group legend={t("iam")} value={role} onValueChange={(v) => setRole(v as "farmer" | "fpo")} orientation="horizontal" appearance="card">
              <Radio.Item value="farmer" label={t("farmer")} />
              <Radio.Item value="fpo" label={t("fpo")} />
            </Radio.Group>
            <Input label={t("name")} value={name} onChange={(e) => setName(e.target.value)} required size="lg" placeholder="Ramesh Patil" />
          </>
        )}

        <Input label={t("phone")} type="tel" inputMode="numeric" autoComplete="tel" value={phone}
          onChange={(e) => setPhone(e.target.value)} required size="lg" placeholder="+91 98XXXXXXXX" />
        <Input label={t("password")} type="password" autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={password} onChange={(e) => setPassword(e.target.value)} required size="lg" />

        {mode === "register" && (
          <>
            <Select label={t("village")} size="lg" value={village} items={villageItems} onValueChange={(v) => v && setVillage(v as string)} />
            {role === "fpo" && <Input label={t("fpoName")} value={fpoName} onChange={(e) => setFpoName(e.target.value)} size="lg" />}
            <Checkbox label={t("consent")} checked={consent} onCheckedChange={(c) => setConsent(!!c)} />
          </>
        )}

        {err && <Banner variant="error" icon={<WarningCircle weight="fill" />} title={err} />}

        <Button type="submit" variant="primary" size="lg" loading={busy} className="w-full justify-center">
          {mode === "login" ? t("login") : t("register")}
        </Button>

        <p className="text-center text-kumo-subtle">
          {mode === "login" ? t("noAccount") : t("haveAccount")}{" "}
          <Link className="font-semibold text-kumo-default underline" to={mode === "login" ? "/register" : "/login"}>
            {mode === "login" ? t("register") : t("login")}
          </Link>
        </p>
        {mode === "login" && <DemoSwitch />}
      </form>
    </div>
  );
}
