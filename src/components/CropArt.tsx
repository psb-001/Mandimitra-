// Cartoon crop characters in the same flat style as the "Mitra" onion mascot:
// thick outline, flat fill, one highlight, and the shared happy face.
const O = "#3c3c3c";
const S = { stroke: O, strokeWidth: 4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

type Art = { body: React.ReactNode; face: [number, number, number?] };

const leaf = (d: string, fill = "#58cc02") => <path d={d} fill={fill} {...S} />;
const shine = (cx: number, cy: number, rx = 5, ry = 9, rot = 20, fill = "#fff") => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} opacity=".45" transform={`rotate(${rot} ${cx} ${cy})`} />
);

const round = (fill: string, top?: React.ReactNode, r = 34, cy = 58): Art => ({
  body: <>{top}<circle cx="50" cy={cy} r={r} fill={fill} {...S} />{shine(34, cy - 14)}</>,
  face: [50, cy + 2],
});

const ART: Record<string, Art> = {
  onion: {
    body: <>
      {leaf("M50 24 C44 12 34 8 28 10 C31 20 40 25 50 26 Z")}{leaf("M50 24 C55 10 66 6 74 8 C71 19 61 25 50 26 Z", "#89e219")}
      <path d="M50 22 C74 28 88 48 84 70 C80 90 66 96 50 96 C34 96 20 90 16 70 C12 48 26 28 50 22 Z" fill="#ff86d0" {...S} />
      <path d="M50 24 C62 34 66 52 64 72 C62 88 56 94 50 95" fill="none" stroke="#e05bab" strokeWidth="3" />
      <path d="M50 24 C38 34 34 52 36 72 C38 88 44 94 50 95" fill="none" stroke="#e05bab" strokeWidth="3" />
      {shine(32, 50)}</>,
    face: [50, 64],
  },
  tomato: round("#ff4b4b", undefined, 36, 58),
  potato: {
    body: <><path d="M20 56 C18 34 40 24 58 28 C80 32 86 50 82 66 C78 84 60 92 42 88 C26 84 21 72 20 56 Z" fill="#cd9b5e" {...S} />
      {shine(34, 44)}<circle cx="70" cy="44" r="2.5" fill="#8a6235" /><circle cx="30" cy="72" r="2.5" fill="#8a6235" /><circle cx="64" cy="80" r="2" fill="#8a6235" /></>,
    face: [52, 60],
  },
  brinjal: {
    body: <><path d="M40 30 C26 44 22 72 34 86 C46 98 70 94 78 80 C86 64 74 48 62 34 Z" fill="#9069cd" {...S} />
      {leaf("M36 34 C40 20 58 18 66 32 C60 30 56 34 52 38 C48 32 42 32 36 34 Z")}<path d="M52 22 L56 8" {...S} fill="none" />{shine(38, 58, 5, 12, 15)}</>,
    face: [56, 66, 0.9],
  },
  "bhindi-ladies-finger": {
    body: <><path d="M58 14 C70 30 72 60 60 84 C56 92 46 94 42 88 C34 70 38 40 50 18 Z" fill="#58cc02" {...S} />
      <path d="M52 22 C50 44 50 66 52 86" fill="none" stroke="#3d9900" strokeWidth="3" />
      <path d="M50 14 L58 6" {...S} fill="none" />{shine(46, 46, 3, 10, 5)}</>,
    face: [54, 58, 0.75],
  },
  "green-chilli": {
    body: <><path d="M62 18 C74 36 70 66 46 84 C36 92 24 92 22 86 C40 78 52 60 50 26 Z" fill="#58a700" {...S} />
      <path d="M56 20 C58 12 66 8 72 10" {...S} fill="none" />{shine(54, 40, 3, 9, 15)}</>,
    face: [52, 54, 0.75],
  },
  cabbage: round("#89e219", undefined, 36, 58),
  cauliflower: {
    body: <>{leaf("M14 64 C10 44 24 36 34 44 L40 74 Z")}{leaf("M86 64 C90 44 76 36 66 44 L60 74 Z")}
      <path d="M22 52 C18 34 34 22 50 24 C66 22 82 34 78 52 C84 70 70 90 50 90 C30 90 16 70 22 52 Z" fill="#fff5d6" {...S} />
      <circle cx="36" cy="38" r="6" fill="#ffe8a0" /><circle cx="62" cy="34" r="6" fill="#ffe8a0" /><circle cx="70" cy="56" r="5" fill="#ffe8a0" /></>,
    face: [50, 62],
  },
  "cucumbar-kheera": {
    body: <><rect x="30" y="14" width="40" height="78" rx="20" fill="#58cc02" {...S} />
      <circle cx="42" cy="30" r="2" fill="#3d9900" /><circle cx="60" cy="80" r="2" fill="#3d9900" />{shine(40, 46, 4, 12, 0)}</>,
    face: [50, 56, 0.85],
  },
  "ginger-green": {
    body: <><path d="M18 60 C14 44 26 38 34 42 C34 28 50 24 56 34 C64 24 82 30 80 46 C90 52 88 72 74 74 C70 88 50 90 42 80 C28 84 18 74 18 60 Z" fill="#e6a23c" {...S} />
      {shine(30, 54, 4, 8)}</>,
    face: [52, 58, 0.9],
  },
  carrot: {
    body: <>{leaf("M48 26 C38 12 30 10 26 14 C32 22 40 26 48 28 Z")}{leaf("M50 26 C50 10 56 4 62 6 C60 16 56 22 52 28 Z", "#89e219")}{leaf("M52 28 C62 16 72 14 76 18 C70 26 60 28 52 30 Z")}
      <path d="M30 32 C40 26 62 26 72 32 C70 56 60 80 52 94 C48 96 46 94 44 90 C38 76 30 54 30 32 Z" fill="#ff9600" {...S} />
      <path d="M38 50 L46 50 M58 64 L64 64" stroke="#d97a00" strokeWidth="3" strokeLinecap="round" />{shine(40, 40, 4, 8, 10)}</>,
    face: [51, 50, 0.85],
  },
  "bitter-gourd": {
    body: <><path d="M50 10 C70 24 74 60 62 84 C56 94 44 94 38 84 C26 60 30 24 50 10 Z" fill="#58a700" {...S} />
      <path d="M44 24 C40 46 40 66 44 84 M56 24 C60 46 60 66 56 84" fill="none" stroke="#3d7a00" strokeWidth="3" /></>,
    face: [50, 54, 0.8],
  },
  "bottle-gourd": {
    body: <><path d="M44 12 C56 10 58 20 56 32 C76 40 82 62 72 80 C62 96 38 96 28 80 C18 62 26 40 44 32 C42 22 40 14 44 12 Z" fill="#a5ed6e" {...S} />
      {shine(36, 56)}</>,
    face: [50, 64],
  },
  "coriander-leaves": {
    body: <><path d="M50 92 L50 62" {...S} fill="none" />
      <path d="M50 64 C24 66 14 46 22 34 C28 22 40 22 44 30 C46 16 60 14 64 26 C76 22 88 36 80 50 C74 62 62 66 50 64 Z" fill="#58cc02" {...S} />
      {shine(32, 38, 4, 7)}</>,
    face: [50, 46, 0.85],
  },
  spinach: {
    body: <><path d="M50 94 L50 70" {...S} fill="none" />
      <path d="M50 72 C22 66 16 36 30 22 C40 12 60 12 70 22 C84 36 78 66 50 72 Z" fill="#3d9900" {...S} />
      <path d="M50 70 L50 24" stroke="#2c7000" strokeWidth="3" />{shine(34, 34, 4, 8)}</>,
    face: [50, 46, 0.85],
  },
  pomegranate: round("#ea2b2b", <path d="M42 26 L40 16 L46 20 L50 12 L54 20 L60 16 L58 26 Z" fill="#c21f1f" {...S} />, 34, 60),
  "mousambi-sweet-lime": round("#ffc800", leaf("M52 26 C56 14 68 10 76 14 C72 24 62 28 52 28 Z"), 34, 60),
  lime: round("#a5ed6e", leaf("M52 26 C56 14 68 10 76 14 C72 24 62 28 52 28 Z", "#58cc02"), 32, 60),
  guava: {
    body: <>{leaf("M52 20 C56 10 68 6 74 10 C70 18 62 22 52 22 Z")}
      <path d="M50 20 C66 20 72 34 74 46 C86 58 82 90 50 92 C18 90 14 58 26 46 C28 34 34 20 50 20 Z" fill="#89e219" {...S} />{shine(34, 52)}</>,
    face: [50, 62],
  },
  papaya: {
    body: <><path d="M50 10 C74 14 82 44 78 66 C74 86 62 94 50 94 C38 94 26 86 22 66 C18 44 26 14 50 10 Z" fill="#ff9600" {...S} />
      <path d="M44 12 C52 8 58 10 56 14" fill="#58cc02" {...S} />{shine(34, 46, 5, 12)}</>,
    face: [50, 60],
  },
  "chikoos-sapota": round("#a5713a", undefined, 34, 58),
  seetapal: {
    body: <><circle cx="50" cy="58" r="35" fill="#7ac70c" {...S} />
      <path d="M26 46 Q38 40 50 46 Q62 40 74 46 M20 64 Q34 58 50 64 Q66 58 80 64 M30 80 Q40 74 50 80 Q60 74 70 80" fill="none" stroke="#4e8a00" strokeWidth="3" />
      <path d="M50 23 L52 12" {...S} fill="none" /></>,
    face: [50, 60],
  },
  soybean: {
    body: <><path d="M20 62 C16 40 40 26 60 30 C80 34 88 52 80 68 C72 82 50 86 36 80 C26 76 22 70 20 62 Z" fill="#e6c35c" {...S} />
      {shine(34, 46)}</>,
    face: [52, 58],
  },
  wheat: {
    body: <><path d="M50 96 L50 54" {...S} fill="none" />
      {[20, 34, 48].map((y) => <g key={y}>
        <ellipse cx="40" cy={y + 6} rx="9" ry="13" fill="#ffc800" {...S} transform={`rotate(-25 40 ${y + 6})`} />
        <ellipse cx="60" cy={y + 6} rx="9" ry="13" fill="#ffc800" {...S} transform={`rotate(25 60 ${y + 6})`} />
      </g>)}
      <ellipse cx="50" cy="22" rx="9" ry="14" fill="#ffd84d" {...S} /></>,
    face: [50, 42, 0.75],
  },
  maize: {
    body: <>{leaf("M30 92 C14 70 18 46 34 34 C34 54 40 74 50 92 Z")}{leaf("M70 92 C86 70 82 46 66 34 C66 54 60 74 50 92 Z", "#89e219")}
      <path d="M50 8 C68 14 70 50 62 76 C58 88 42 88 38 76 C30 50 32 14 50 8 Z" fill="#ffc800" {...S} /></>,
    face: [50, 46, 0.85],
  },
  "jowar-sorghum": {
    body: <><path d="M50 96 L50 70" {...S} fill="none" />
      <path d="M50 12 C70 16 78 40 72 56 C68 70 58 74 50 74 C42 74 32 70 28 56 C22 40 30 16 50 12 Z" fill="#d9a441" {...S} />
      <circle cx="40" cy="30" r="3" fill="#b07f22" /><circle cx="60" cy="28" r="3" fill="#b07f22" /><circle cx="66" cy="50" r="3" fill="#b07f22" /></>,
    face: [50, 50, 0.85],
  },
  cotton: {
    body: <><path d="M26 76 C20 86 30 96 40 88 C46 96 58 96 62 88 C72 96 82 86 76 76 Z" fill="#a5713a" {...S} />
      <path d="M24 56 C12 52 14 32 28 32 C28 18 46 14 52 24 C60 12 80 18 76 34 C90 36 90 56 78 60 C80 76 60 82 50 74 C40 82 20 76 24 56 Z" fill="#fff" {...S} /></>,
    face: [50, 50],
  },
  rice: {
    body: <><path d="M14 56 L86 56 C84 78 68 92 50 92 C32 92 16 78 14 56 Z" fill="#1cb0f6" {...S} />
      <path d="M18 56 C18 34 34 26 50 26 C66 26 82 34 82 56 Z" fill="#fff" {...S} />
      <path d="M36 40 l4 -3 M56 36 l4 2 M66 46 l3 -3" stroke="#d0d0d0" strokeWidth="3" strokeLinecap="round" /></>,
    face: [50, 72, 0.8],
  },
};

const FALLBACK = (fill: string): Art => round(fill);

function Face({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="-11" cy="-4" rx="5" ry="6.5" fill={O} />
      <ellipse cx="11" cy="-4" rx="5" ry="6.5" fill={O} />
      <circle cx="-9.2" cy="-6.6" r="1.9" fill="#fff" />
      <circle cx="12.8" cy="-6.6" r="1.9" fill="#fff" />
      <circle cx="-20" cy="6" r="4.5" fill="#ff4b4b" opacity=".35" />
      <circle cx="20" cy="6" r="4.5" fill="#ff4b4b" opacity=".35" />
      <path d="M-8 4 Q0 14 8 4 Z" fill="#9b1c1c" stroke={O} strokeWidth="2.6" strokeLinejoin="round" />
    </g>
  );
}

export const hasArt = (crop: string) => crop in ART;

export default function CropArt({ crop, color = "#58cc02", size = 44 }: { crop: string; color?: string; size?: number }) {
  const art = ART[crop] ?? FALLBACK(color);
  const [x, y, s] = art.face;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="crop-art">
      {art.body}
      <Face x={x} y={y} s={s} />
    </svg>
  );
}
