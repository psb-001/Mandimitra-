import { useEffect, useState } from "react";
import { WifiSlash } from "@phosphor-icons/react";

/** Shows a small banner while the device is offline. */
export default function OfflineBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  if (online) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-[1000] flex items-center justify-center gap-2 bg-[#ff9600] px-3 py-1.5 text-sm font-extrabold text-white">
      <WifiSlash size={16} weight="bold" /> Offline — showing saved data
    </div>
  );
}
