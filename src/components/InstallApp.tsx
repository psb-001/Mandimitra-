import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, LayerCard } from "@cloudflare/kumo";
import { DownloadSimple } from "@phosphor-icons/react";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Chrome/Android fire this once the app is installable; keep it for our own button.
let deferred: PromptEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as PromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    listeners.forEach((l) => l());
  });
}

const standalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/** "Install app" card: native prompt on Android/desktop Chrome, Share → Add to Home Screen hint on iPhone. */
export default function InstallApp() {
  const { t } = useTranslation();
  const [, rerender] = useState(0);
  useEffect(() => {
    const l = () => rerender((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);

  if (standalone()) return null;
  if (!deferred && !isIos()) return null;

  return (
    <LayerCard className="flex items-center justify-between gap-3 p-4">
      <div>
        <p className="font-semibold text-kumo-default">{t("installApp")}</p>
        <p className="text-sm text-kumo-subtle">{isIos() && !deferred ? t("installIos") : t("installSub")}</p>
      </div>
      {deferred && (
        <Button variant="primary" icon={<DownloadSimple />} onClick={async () => {
          await deferred!.prompt();
          await deferred!.userChoice;
          deferred = null;
          rerender((n) => n + 1);
        }}>{t("install")}</Button>
      )}
    </LayerCard>
  );
}
