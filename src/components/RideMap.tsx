"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";

export type MapMarker = { lat: number; lng: number; color: string; label: string; radius?: number };

type Props = {
  markers: MapMarker[];
  line?: [number, number][];
  fitKey: string; // the map re-fits only when this key changes, not on every GPS tick
};

function FitBounds({ points, fitKey }: { points: [number, number][]; fitKey: string }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points, { padding: [40, 40] });
    else if (points.length === 1) map.setView(points[0], 14);
  }, [fitKey, map]);
  return null;
}

export default function RideMap({ markers, line, fitKey }: Props) {
  const points = markers.map((m) => [m.lat, m.lng] as [number, number]);
  const center: [number, number] = points[0] ?? [14.72, -17.46];

  return (
    <div className="h-80 w-full overflow-hidden rounded-2xl bg-slate-200 shadow-sm">
      <MapContainer center={center} zoom={12} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap"
        />
        {line && line.length > 1 && (
          <Polyline positions={line} pathOptions={{ color: "#0b7a3b", weight: 4, dashArray: "6 8" }} />
        )}
        {markers.map((m, i) => (
          <CircleMarker
            key={i}
            center={[m.lat, m.lng]}
            radius={m.radius ?? 9}
            pathOptions={{ color: "#ffffff", weight: 2, fillColor: m.color, fillOpacity: 1 }}
          >
            <Tooltip>{m.label}</Tooltip>
          </CircleMarker>
        ))}
        <FitBounds points={points} fitKey={fitKey} />
      </MapContainer>
    </div>
  );
}
