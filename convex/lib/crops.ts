// Shared crop helpers: stable keys for Agmarknet commodity names + local-language names.

/** "Bhindi(Ladies Finger)" → "bhindi-ladies-finger"; keeps legacy keys onion/tomato/soybean. */
export function cropKey(commodity: string) {
  const k = commodity
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return k === "soyabean" ? "soybean" : k;
}

/** Marathi / Hindi names for common Agmarknet commodities (key → [mr, hi]). */
export const CROP_LOCAL: Record<string, [string, string]> = {
  onion: ["कांदा", "प्याज"],
  tomato: ["टोमॅटो", "टमाटर"],
  soybean: ["सोयाबीन", "सोयाबीन"],
  potato: ["बटाटा", "आलू"],
  garlic: ["लसूण", "लहसुन"],
  "ginger-green": ["आले", "अदरक"],
  "green-chilli": ["हिरवी मिरची", "हरी मिर्च"],
  "chilly-capsicum": ["ढोबळी मिरची", "शिमला मिर्च"],
  "bhindi-ladies-finger": ["भेंडी", "भिंडी"],
  brinjal: ["वांगी", "बैंगन"],
  cabbage: ["कोबी", "पत्ता गोभी"],
  cauliflower: ["फ्लॉवर", "फूलगोभी"],
  carrot: ["गाजर", "गाजर"],
  "cucumbar-cucumber": ["काकडी", "खीरा"],
  "bitter-gourd": ["कारले", "करेला"],
  "bottle-gourd": ["दुधी भोपळा", "लौकी"],
  "ridgeguard-tori": ["दोडका", "तोरई"],
  pumpkin: ["भोपळा", "कद्दू"],
  "cluster-beans": ["गवार", "ग्वार"],
  beans: ["शेंगा", "फलियाँ"],
  "green-peas": ["वाटाणा", "हरी मटर"],
  "peas-wet": ["वाटाणा", "मटर"],
  spinach: ["पालक", "पालक"],
  "methi-leaves": ["मेथी", "मेथी"],
  "coriander-leaves": ["कोथिंबीर", "धनिया"],
  "drumstick": ["शेवगा", "सहजन"],
  "sweet-potato": ["रताळे", "शकरकंद"],
  raddish: ["मुळा", "मूली"],
  beetroot: ["बीट", "चुकंदर"],
  lemon: ["लिंबू", "नींबू"],
  banana: ["केळी", "केला"],
  "banana-green": ["कच्ची केळी", "कच्चा केला"],
  mango: ["आंबा", "आम"],
  "mango-raw-ripe": ["आंबा", "आम"],
  pomegranate: ["डाळिंब", "अनार"],
  grapes: ["द्राक्षे", "अंगूर"],
  orange: ["संत्री", "संतरा"],
  "mousambi-sweet-lime": ["मोसंबी", "मौसमी"],
  papaya: ["पपई", "पपीता"],
  guava: ["पेरू", "अमरूद"],
  apple: ["सफरचंद", "सेब"],
  "water-melon": ["कलिंगड", "तरबूज"],
  "chikoos-sapota": ["चिकू", "चीकू"],
  pineapple: ["अननस", "अनानास"],
  "custard-apple-sharifa": ["सीताफळ", "शरीफा"],
  coconut: ["नारळ", "नारियल"],
  "wheat": ["गहू", "गेहूं"],
  "jowar-sorghum": ["ज्वारी", "ज्वार"],
  "bajra-pearl-millet-cumbu": ["बाजरी", "बाजरा"],
  "maize": ["मका", "मक्का"],
  "paddy-dhan-common": ["भात", "धान"],
  "rice": ["तांदूळ", "चावल"],
  "bengal-gram-gram-whole": ["हरभरा", "चना"],
  "green-gram-moong-whole": ["मूग", "मूंग"],
  "black-gram-urd-beans-whole": ["उडीद", "उड़द"],
  "arhar-tur-red-gram-whole": ["तूर", "अरहर"],
  "groundnut": ["शेंगदाणा", "मूंगफली"],
  "cotton": ["कापूस", "कपास"],
  "turmeric": ["हळद", "हल्दी"],
  "sunflower": ["सूर्यफूल", "सूरजमुखी"],
};

export function cropLocalName(key: string, fallback: string, lang: string) {
  const l = CROP_LOCAL[key];
  if (!l || lang === "en") return fallback;
  return lang === "mr" ? l[0] : l[1];
}

/** Common spoken names that differ from Agmarknet's commodity names. */
const ALIASES: Record<string, string[]> = {
  "bhindi-ladies-finger": ["okra", "lady finger", "ladies finger", "bhindi", "bhendi"],
  "ginger-green": ["ginger", "आलं", "आले", "अद्रक", "adrak"],
  "green-chilli": ["chilli", "chili", "mirchi"],
  "brinjal": ["eggplant", "baingan", "vangi"],
  "onion": ["kanda", "pyaz", "pyaaz"],
  "potato": ["batata", "aloo", "alu"],
  "tomato": ["tamatar"],
  "pomegranate": ["anar", "dalimb", "dalimba"],
};

/** Match spoken / typed crop text (any language) against known crops. */
export function matchCrop(input: string, crops: { key: string; name: string }[]) {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  const k = cropKey(s);
  return (
    crops.find((c) => c.key === k) ??
    crops.find((c) => (CROP_LOCAL[c.key] ?? []).some((w) => s.includes(w) || w.includes(s))) ??
    crops.find((c) => (ALIASES[c.key] ?? []).some((w) => s.includes(w))) ??
    crops.find((c) => c.name.toLowerCase().includes(s) || s.includes(c.name.toLowerCase().split("(")[0].trim())) ??
    null
  );
}
