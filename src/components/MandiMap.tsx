import { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Tooltip, Polyline, useMap } from "react-leaflet";

export type Pin = { lat: number; lng: number; label: string; kind: "you" | "best" | "mandi" | "lot" };

// Leaflet writes SVG attributes, so resolve Kumo theme tokens to concrete colors.
const token = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

export default function MandiMap({ pins, height = 220 }: { pins: Pin[]; height?: number }) {
  const brand = token("--color-kumo-brand", "#f6821f");
  const ink = token("--color-kumo-neutral-950", "#111");
  const muted = token("--color-kumo-neutral-750", "#888");
  const color = { you: ink, best: brand, mandi: muted, lot: brand };
  const you = pins.find((p) => p.kind === "you");
  const best = pins.find((p) => p.kind === "best");
  const bounds = pins.length > 1 ? (pins.map((p) => [p.lat, p.lng]) as [number, number][]) : undefined;

  return (
    <div className="relative isolate z-0 overflow-hidden rounded-lg ring ring-kumo-line" style={{ height }}>
      <MapContainer
        key={pins.map((p) => p.lat + p.lng).join()}
        bounds={bounds}
        boundsOptions={{ padding: [30, 30] }}
        center={you ? [you.lat, you.lng] : [20, 74]}
        zoom={9}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={false}
      >
        <FitBounds pins={pins} />
        <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {you && best && <Polyline positions={[[you.lat, you.lng], [best.lat, best.lng]]} pathOptions={{ color: brand, dashArray: "6 6" }} />}
        {pins.map((p, i) => (
          <CircleMarker key={i} center={[p.lat, p.lng]} radius={p.kind === "mandi" ? 8 : 11}
            pathOptions={{ color: "#fff", weight: 2, fillColor: color[p.kind], fillOpacity: 1 }}>
            <Tooltip permanent={p.kind !== "mandi"} direction="top" offset={[0, -8]}>{p.label}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}

/** Re-fit the view whenever the set of pins changes (crop switch, data arriving). */
function FitBounds({ pins }: { pins: Pin[] }) {
  const map = useMap();
  const sig = pins.map((p) => `${p.lat},${p.lng}`).join("|");
  useEffect(() => {
    if (pins.length > 1) map.fitBounds(pins.map((p) => [p.lat, p.lng]) as [number, number][], { padding: [30, 30], maxZoom: 11 });
    else if (pins.length === 1) map.setView([pins[0].lat, pins[0].lng], 10);
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
