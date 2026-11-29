import DemoSwitch from "../components/DemoSwitch";
import { ReactNode } from "react";
import { Route, Routes, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@cloudflare/kumo";
import { SquaresFour, Package, UsersThree, CurrencyInr, SignOut, Plus } from "@phosphor-icons/react";
import { useSession } from "../lib/session";
import LangSwitch from "../components/LangSwitch";
import Overview from "./Overview";
import NewLot from "./NewLot";
import LotDetail from "./LotDetail";
import Payments from "./Payments";
import Farmers from "./Farmers";

export default function FpoShell() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const { me, logout } = useSession();
  const items = [
    { to: "/", icon: SquaresFour, label: t("overview") },
    { to: "/lots/new", icon: Package, label: t("newLot") },
    { to: "/farmers", icon: UsersThree, label: t("farmers") },
    { to: "/payments", icon: CurrencyInr, label: t("payments") },
  ];
  const active = (to: string) => (to === "/" ? pathname === "/" || pathname.startsWith("/lots/") && pathname !== "/lots/new" : pathname === to);

  return (
    <div className="flex min-h-full bg-kumo-canvas">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col gap-1 border-r border-kumo-line bg-kumo-base p-4">
        <p className="mb-6 px-2 text-lg font-bold text-kumo-default">{t("appName")} <span className="text-xs font-normal text-kumo-subtle">FPO</span></p>
        {items.map(({ to, icon: Icon, label }) => (
          <Button key={to} variant={active(to) ? "secondary" : "ghost"} icon={<Icon size={18} />} className="w-full !justify-start" onClick={() => nav(to)}>
            {label}
          </Button>
        ))}
        <div className="mt-auto">
          <p className="px-2 text-sm text-kumo-subtle">{me?.name}</p>
          <DemoSwitch />
          <Button variant="ghost" icon={<SignOut />} className="!justify-start w-full" onClick={logout}>{t("logout")}</Button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-8 py-7">
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/lots/new" element={<NewLot />} />
          <Route path="/lots/:id" element={<LotDetail />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="/farmers" element={<Farmers />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

/** Shared desktop page header: title, breadcrumb line, language + New lot. */
export function FpoHeader({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-kumo-default lg:text-3xl">{title}</h1>
        {sub && <p className="text-sm text-kumo-subtle">{sub}</p>}
      </div>
      <div className="flex items-center gap-2">
        {children}
        <LangSwitch size="base" />
        <Button variant="primary" icon={<Plus />} onClick={() => nav("/lots/new")}>{t("newLot")}</Button>
      </div>
    </div>
  );
}
