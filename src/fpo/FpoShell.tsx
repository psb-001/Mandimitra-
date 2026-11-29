import Mascot from "../components/Mascot";
import DemoSwitch from "../components/DemoSwitch";
import { ReactNode } from "react";
import { Route, Routes, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@cloudflare/kumo";
import { SquaresFour, Package, UsersThree, CurrencyInr, SignOut, Plus, Images } from "@phosphor-icons/react";
import { useSession } from "../lib/session";
import LangSwitch from "../components/LangSwitch";
import Overview from "./Overview";
import NewLot from "./NewLot";
import LotDetail from "./LotDetail";
import Payments from "./Payments";
import Farmers from "./Farmers";
import Photos from "./Photos";

export default function FpoShell() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const { me, logout } = useSession();
  const items = [
    { to: "/", icon: SquaresFour, label: t("overview"), color: "var(--duo-green)" },
    { to: "/lots/new", icon: Package, label: t("newLot"), color: "var(--duo-orange)" },
    { to: "/farmers", icon: UsersThree, label: t("farmers"), color: "var(--duo-blue)" },
    { to: "/photos", icon: Images, label: t("photosNav"), color: "#ce82ff" },
    { to: "/payments", icon: CurrencyInr, label: t("payments"), color: "var(--duo-yellow)" },
  ];
  const active = (to: string) => (to === "/" ? pathname === "/" || pathname.startsWith("/lots/") && pathname !== "/lots/new" : pathname === to);

  return (
    <div className="flex min-h-full bg-kumo-canvas">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col gap-1 border-r border-kumo-line bg-kumo-base p-4">
        <div className="mb-6 flex items-center gap-2 px-1">
          <Mascot mood="happy" size={44} />
          <div>
            <p className="text-xl leading-tight font-black text-[var(--duo-green)]">{t("appName")}</p>
            <p className="text-xs font-extrabold tracking-widest text-kumo-subtle uppercase">FPO</p>
          </div>
        </div>
        {items.map(({ to, icon: Icon, label, color }) => (
          <button key={to} type="button" onClick={() => nav(to)} data-active={active(to) || undefined}
            className="fpo-nav flex w-full items-center gap-3 rounded-xl border-2 border-transparent px-2 py-2 text-left font-extrabold tracking-wide text-kumo-subtle uppercase">
            <span className="grid size-9 place-items-center rounded-xl text-white" style={{ background: color }}><Icon size={20} weight="fill" /></span>
            <span className="text-sm">{label}</span>
          </button>
        ))}
        <div className="mt-auto">
          <div className="mb-2 rounded-xl border-2 border-b-4 border-kumo-line p-3">
            <p className="mb-2 font-extrabold text-kumo-default">{me?.name}</p>
            <DemoSwitch />
          </div>
          <Button variant="ghost" icon={<SignOut />} className="!justify-start w-full" onClick={logout}>{t("logout")}</Button>
        </div>
      </aside>
      <main className="fpo-main min-w-0 flex-1 px-8 py-7">
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/lots/new" element={<NewLot />} />
          <Route path="/lots/:id" element={<LotDetail />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="/farmers" element={<Farmers />} />
          <Route path="/photos" element={<Photos />} />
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
