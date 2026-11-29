import CropArt from "./CropArt";

// Flat colour per crop (Duolingo palette); fallback picks from the palette by name.
const COLOR: Record<string, string> = {
  onion: "#ff86d0", tomato: "#ff4b4b", potato: "#cd9b5e", brinjal: "#9069cd", "bhindi-ladies-finger": "#58cc02",
  "green-chilli": "#58a700", cabbage: "#89e219", cauliflower: "#ffc800", "cucumbar-kheera": "#58cc02", "ginger-green": "#e6a23c",
  carrot: "#ff9600", "bitter-gourd": "#58a700", "bottle-gourd": "#89e219", "coriander-leaves": "#58cc02", spinach: "#3d9900",
  pomegranate: "#ea2b2b", "mousambi-sweet-lime": "#ffc800", guava: "#89e219", papaya: "#ff9600", "chikoos-sapota": "#a5713a",
  seetapal: "#7ac70c", lime: "#a5ed6e", soybean: "#e6c35c", wheat: "#ffc800", maize: "#ffc800", "jowar-sorghum": "#d9a441",
  cotton: "#1cb0f6", rice: "#ffffff",
};
const PALETTE = ["#58cc02", "#1cb0f6", "#ff9600", "#ff4b4b", "#ce82ff", "#ffc800", "#ff86d0"];

function colorFor(key: string) {
  if (COLOR[key]) return COLOR[key];
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

/** Crop tile: a cartoon character per crop (same style as the Mitra mascot) on a soft tint. */
export default function CropAvatar({ crop, size = 44 }: { crop: string; label?: string; size?: number }) {
  const bg = colorFor(crop);
  return (
    <span className="crop-avatar grid shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-b-4"
      style={{ width: size, height: size, background: `color-mix(in srgb, ${bg} 22%, white)`, borderColor: "rgba(0,0,0,.12)" }}
      aria-hidden="true">
      <CropArt crop={crop} color={bg} size={size * 0.86} />
    </span>
  );
}
