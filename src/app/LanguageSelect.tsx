import Mascot from "../components/Mascot";
import { useState } from "react";
import { Button, Radio } from "@cloudflare/kumo";
import { Lang, setLang } from "../i18n";
import { LANG_LABEL } from "../components/LangSwitch";

/** M0 · Language select — shown once before login. */
export default function LanguageSelect({ onDone }: { onDone: () => void }) {
  const [lang, setL] = useState<Lang>("mr");
  return (
    <div className="flex min-h-full items-center justify-center bg-kumo-canvas px-6">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Mascot mood="wave" size={120} />
          <h1 className="text-3xl font-bold text-kumo-default">Mandi Mitra</h1>
          <p className="text-kumo-subtle">Choose your language · भाषा निवडा</p>
        </div>
        <Radio.Group legend="Language" value={lang} onValueChange={(v) => setL(v as Lang)} appearance="card">
          {(Object.keys(LANG_LABEL) as Lang[]).map((l) => (
            <Radio.Item key={l} value={l} label={LANG_LABEL[l]} />
          ))}
        </Radio.Group>
        <Button variant="primary" size="lg" className="w-full justify-center" onClick={() => { setLang(lang); onDone(); }}>
          {lang === "en" ? "Continue" : lang === "hi" ? "आगे बढ़ें" : "पुढे जा"}
        </Button>
      </div>
    </div>
  );
}
