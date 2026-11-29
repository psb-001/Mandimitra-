import { useTranslation } from "react-i18next";
import { Select } from "@cloudflare/kumo";
import { Lang, setLang } from "../i18n";

export const LANG_LABEL: Record<Lang, string> = { mr: "मराठी", hi: "हिंदी", en: "English" };

/** Compact language picker (wireframe: "EN ▾" pill top-right). */
export default function LangSwitch({ onChange, size = "sm" }: { onChange?: (l: Lang) => void; size?: "sm" | "base" }) {
  const { i18n } = useTranslation();
  return (
    <Select
      aria-label="Language"
      size={size}
      className="w-auto min-w-0"
      value={i18n.language}
      items={LANG_LABEL}
      onValueChange={(v) => {
        if (!v) return;
        setLang(v as Lang);
        onChange?.(v as Lang);
      }}
    />
  );
}
