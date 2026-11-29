import { lazy, Suspense } from "react";
import { NavLink, Route, Routes, Navigate } from "react-router-dom";
import { Loader } from "@cloudflare/kumo";
import { useTranslation } from "react-i18next";
import { House, Storefront, UsersThree, UserCircle } from "@phosphor-icons/react";
import Home from "./Home";
import BestMandi from "./BestMandi";
import Lots from "./Lots";
import AddProduce from "./AddProduce";
const loadVoice = () => import("./Voice");
const Voice = lazy(loadVoice);
// Download the voice screen in the background so the mic opens instantly.
if (typeof window !== "undefined") (window.requestIdleCallback ?? setTimeout)(() => void loadVoice());
import Settings from "./Settings";

export default function FarmerShell() {
  const { t } = useTranslation();
  const tabs = [
    { to: "/", icon: House, label: t("home") },
    { to: "/sell", icon: Storefront, label: t("mandis") },
    { to: "/lots", icon: UsersThree, label: t("lots") },
    { to: "/settings", icon: UserCircle, label: t("profile") },
  ];
  return (
    <Routes>
      <Route path="/voice" element={<Suspense fallback={<div className="grid h-full place-items-center"><Loader /></div>}><Voice /></Suspense>} />
      <Route
        path="*"
        element={
          <div className="mx-auto flex min-h-full max-w-md flex-col bg-kumo-canvas">
            <main className="flex-1 px-5 pb-28 pt-8">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/sell" element={<BestMandi />} />
                <Route path="/produce/new" element={<AddProduce />} />
                <Route path="/lots" element={<Lots />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <nav className="fixed inset-x-0 bottom-0 z-[1000] mx-auto max-w-md border-t border-kumo-line bg-kumo-base pb-[env(safe-area-inset-bottom)]">
              <ul className="grid grid-cols-4">
                {tabs.map(({ to, icon: Icon, label }) => (
                  <li key={to}>
                    <NavLink to={to} end={to === "/"}
                      className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-xs ${isActive ? "font-semibold text-kumo-default" : "text-kumo-subtle"}`}>
                      {({ isActive }) => (<><Icon size={24} weight={isActive ? "fill" : "regular"} />{label}</>)}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        }
      />
    </Routes>
  );
}
