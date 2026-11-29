// Villages offered at registration (approximate coordinates). Used by UI and the voice tool.
export const VILLAGES = [
  { key: "pimpalgaon", name: "Pimpalgaon Baswant", district: "Nashik", lat: 20.1667, lng: 73.9833 },
  { key: "niphad", name: "Niphad", district: "Nashik", lat: 20.08, lng: 74.11 },
  { key: "ozar", name: "Ozar", district: "Nashik", lat: 20.09, lng: 73.93 },
  { key: "dindori", name: "Dindori", district: "Nashik", lat: 20.2, lng: 73.83 },
  { key: "sinnar", name: "Sinnar", district: "Nashik", lat: 19.85, lng: 74.0 },
  { key: "yeola", name: "Yeola", district: "Nashik", lat: 20.0425, lng: 74.4894 },
  { key: "chandvad", name: "Chandvad", district: "Nashik", lat: 20.33, lng: 74.25 },
  { key: "junnar", name: "Junnar", district: "Pune", lat: 19.2, lng: 73.88 },
  { key: "sangamner", name: "Sangamner", district: "Ahmednagar", lat: 19.57, lng: 74.21 },
  { key: "rahuri", name: "Rahuri", district: "Ahmednagar", lat: 19.39, lng: 74.65 },
] as const;

export const CROPS = ["onion", "tomato", "soybean"] as const;

const CROP_WORDS: Record<string, string> = {
  onion: "onion", kanda: "onion", "कांदा": "onion", "प्याज": "onion", "कांद्या": "onion",
  tomato: "tomato", "टोमॅटो": "tomato", "टमाटर": "tomato", "टोमाटो": "tomato",
  soybean: "soybean", soyabean: "soybean", "सोयाबीन": "soybean",
};

export function normalizeCrop(input: string) {
  const s = input.trim().toLowerCase();
  for (const [w, c] of Object.entries(CROP_WORDS)) if (s.includes(w)) return c;
  return null;
}

export function findVillage(input: string | undefined) {
  if (!input) return VILLAGES[0];
  const s = input.trim().toLowerCase();
  return VILLAGES.find((v) => s.includes(v.key) || v.name.toLowerCase().includes(s)) ?? VILLAGES[0];
}
