import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect, useState } from "react";
import { Loader } from "@cloudflare/kumo";
import { useSession } from "../lib/session";
import { setLang } from "../i18n";
import Auth from "./Auth";
import LanguageSelect from "./LanguageSelect";
import FarmerShell from "../farmer/FarmerShell";
import FpoShell from "../fpo/FpoShell";

export default function App() {
  const { token, me } = useSession();
  const [langChosen, setLangChosen] = useState(() => !!localStorage.getItem("lang"));

  useEffect(() => {
    if (me?.lang && me.lang !== localStorage.getItem("lang")) setLang(me.lang);
  }, [me?.lang]);

  if (token && me === undefined) {
    return <div className="grid h-full place-items-center bg-kumo-canvas"><Loader size="lg" /></div>;
  }
  if (!me) {
    if (!langChosen) return <LanguageSelect onDone={() => setLangChosen(true)} />;
    return (
      <Routes>
        <Route path="/register" element={<Auth mode="register" />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }
  return me.role === "fpo" ? <FpoShell /> : <FarmerShell />;
}
