// "Mitra" — the Mandi Mitra mascot: a cheerful onion with a leafy sprout, drawn as flat
// Duolingo-style vector art (thick outline, flat fills, one highlight). No image assets needed.
export type Mood = "happy" | "wave" | "talk" | "think" | "cheer";

export default function Mascot({ mood = "happy", size = 96, className = "" }: { mood?: Mood; size?: number; className?: string }) {
  const outline = "#3c3c3c";
  return (
    <svg viewBox="0 0 120 130" width={size} height={size * (130 / 120)} className={`mascot mascot-${mood} ${className}`} role="img" aria-label="Mitra">
      {/* sprout */}
      <g className="mascot-sprout" stroke={outline} strokeWidth="4" strokeLinejoin="round">
        <path d="M60 30 C52 14 40 10 32 12 C36 24 46 30 60 32 Z" fill="#58cc02" />
        <path d="M60 30 C66 12 80 6 90 8 C86 22 74 30 60 32 Z" fill="#89e219" />
      </g>
      {/* arms */}
      <g stroke={outline} strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M22 82 Q10 86 12 98" />
        <path className="mascot-arm-r" d={mood === "wave" || mood === "cheer" ? "M98 78 Q114 66 110 50" : "M98 82 Q110 86 108 98"} />
      </g>
      {/* bulb */}
      <path d="M60 28 C88 34 104 58 100 86 C96 112 78 122 60 122 C42 122 24 112 20 86 C16 58 32 34 60 28 Z"
        fill="#ff86d0" stroke={outline} strokeWidth="4" strokeLinejoin="round" />
      <path d="M60 30 C74 40 80 62 78 86 C76 108 68 118 60 121" fill="none" stroke="#e05bab" strokeWidth="3" strokeLinecap="round" />
      <path d="M60 30 C46 40 40 62 42 86 C44 108 52 118 60 121" fill="none" stroke="#e05bab" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="38" cy="62" rx="7" ry="12" fill="#ffc3e8" transform="rotate(20 38 62)" />
      {/* face */}
      <g className="mascot-eyes">
        {mood === "think" ? (
          <>
            <path d="M40 74 Q46 70 52 74" stroke={outline} strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M68 74 Q74 70 80 74" stroke={outline} strokeWidth="4" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="46" cy="74" rx="7" ry="9" fill={outline} />
            <ellipse cx="74" cy="74" rx="7" ry="9" fill={outline} />
            <circle cx="48.5" cy="70.5" r="2.6" fill="#fff" />
            <circle cx="76.5" cy="70.5" r="2.6" fill="#fff" />
          </>
        )}
      </g>
      <circle cx="34" cy="88" r="6" fill="#ff4b4b" opacity=".35" />
      <circle cx="86" cy="88" r="6" fill="#ff4b4b" opacity=".35" />
      {mood === "talk" ? (
        <ellipse className="mascot-mouth" cx="60" cy="94" rx="8" ry="7" fill="#9b1c1c" stroke={outline} strokeWidth="3" />
      ) : mood === "think" ? (
        <path d="M54 96 Q60 93 66 96" stroke={outline} strokeWidth="4" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M48 90 Q60 104 72 90 Z" fill="#9b1c1c" stroke={outline} strokeWidth="3.5" strokeLinejoin="round" />
      )}
    </svg>
  );
}

/** Mascot with a speech bubble — Duolingo's "Duo says…" pattern. */
export function MascotSays({ children, mood = "happy", size = 72 }: { children: React.ReactNode; mood?: Mood; size?: number }) {
  return (
    <div className="flex items-end gap-2">
      <Mascot mood={mood} size={size} className="shrink-0" />
      <div className="mascot-bubble relative mb-4 rounded-2xl border-2 border-b-4 border-kumo-line bg-white px-4 py-2.5 font-bold text-kumo-default">
        {children}
      </div>
    </div>
  );
}
