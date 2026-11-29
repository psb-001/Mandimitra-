import { useState } from "react";
import { useMutation } from "convex/react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Select } from "@cloudflare/kumo";
import { api } from "../../convex/_generated/api";
import { useSession } from "../lib/session";

// Seeded demo accounts (password mandi123) so the app can be tested as different farmers / the FPO.
const DEMO: Record<string, string> = {
  "9000000001": "Sunita Pawar · FPO",
  "9000000002": "Ramesh Jadhav · Pimpalgaon",
  "9000000003": "Sanjay Shinde · Ozar",
  "9000000004": "Meena Kale · Niphad",
  "9000000005": "Vijay Patil · Dindori",
  "9000000006": "Anita Gaikwad · Sinnar",
  "9000000007": "Rahul Deshmukh · Yeola",
  "9000000008": "Kavita More · Chandvad",
  "9000000009": "Suresh Wagh · Junnar",
  "9000000010": "Pooja Thorat · Sangamner",
  "9000000011": "Ganesh Kadam · Rahuri",
  "9000000012": "Lata Bhosale · Ozar",
};

export default function DemoSwitch() {
  const { t } = useTranslation();
  const { me, setToken } = useSession();
  const login = useMutation(api.auth.login);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function pick(phone: string | null) {
    if (!phone || phone === me?.phone) return;
    setBusy(true);
    try {
      setToken(await login({ phone, password: "mandi123" }));
      navigate("/");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Select label={t("demoAccount")} items={DEMO} value={me?.phone ?? null} placeholder={t("demoAccount")}
      onValueChange={(v) => pick(v as string | null)} disabled={busy} className="w-full" />
  );
}
