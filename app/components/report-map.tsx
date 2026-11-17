"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { StatusKey } from "@/lib/reports";

export type MapPoint = {
  id: string;
  title: string;
  latitude: number;
  longitude: number;
  status: StatusKey;
  statusLabel: string;
  meta: string;
};

/** Status colours validated for colour-blind readers (see the statistics page). */
const statusColor: Record<StatusKey, string> = {
  open: "#c98f1c",
  in_progress: "#4b74c4",
  resolved: "#3a9a5f",
  unknown: "#8a958d",
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

export default function ReportMap({
  points,
  label,
  loadingLabel,
  viewLabel,
  interactive = true,
  zoom,
  className,
}: {
  points: MapPoint[];
  label: string;
  loadingLabel: string;
  viewLabel: string;
  interactive?: boolean;
  zoom?: number;
  className?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | null = null;

    // Leaflet touches `window`, so it is loaded only in the browser.
    import("leaflet").then((L) => {
      if (cancelled || !container.current) return;
      map = L.map(container.current, {
        zoomControl: interactive,
        dragging: interactive,
        scrollWheelZoom: false,
        doubleClickZoom: interactive,
        touchZoom: interactive,
        keyboard: interactive,
        attributionControl: true,
      });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const markers = points.map((point) => {
        const marker = L.circleMarker([point.latitude, point.longitude], {
          radius: interactive ? 9 : 11,
          color: "#ffffff",
          weight: 2,
          fillColor: statusColor[point.status],
          fillOpacity: 1,
        });
        if (interactive) {
          marker.bindPopup(
            `<div class="map-popup"><span class="map-popup-status" style="--dot:${statusColor[point.status]}">${escapeHtml(point.statusLabel)}</span>` +
              `<strong>${escapeHtml(point.title)}</strong><small>${escapeHtml(point.meta)}</small>` +
              `<a href="/reports/${encodeURIComponent(point.id)}">${escapeHtml(viewLabel)} →</a></div>`,
          );
        }
        return marker.addTo(map!);
      });

      if (points.length === 1) {
        map.setView([points[0].latitude, points[0].longitude], zoom ?? 16);
      } else if (points.length > 1) {
        map.fitBounds(L.featureGroup(markers).getBounds(), { padding: [36, 36], maxZoom: zoom ?? 15 });
      } else {
        map.setView([41.9981, 21.4254], 12); // Skopje
      }
      setReady(true);
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [points, interactive, zoom, viewLabel]);

  return (
    <div className={`report-map ${className ?? ""}`.trim()} role="region" aria-label={label}>
      <div ref={container} className="report-map-canvas" />
      {!ready && <p className="report-map-loading">{loadingLabel}</p>}
    </div>
  );
}
