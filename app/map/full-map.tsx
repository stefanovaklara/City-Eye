"use client";

import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Map as LeafletMap, CircleMarker } from "leaflet";
import { fill, plural, type Dictionary, type Locale } from "@/lib/dictionaries";
import type { StatusKey } from "@/lib/reports";
import { macedoniaBounds } from "@/lib/city-centers";
import styles from "./map.module.css";

export type FullMapPoint = {
  id: string;
  title: string;
  latitude: number;
  longitude: number;
  status: StatusKey;
  statusLabel: string;
  meta: string;
  approximate: boolean;
};

export type JumpCity = { key: string; label: string; center: [number, number] };

const statusColor: Record<StatusKey, string> = {
  open: "#c98f1c",
  in_progress: "#4b74c4",
  resolved: "#3a9a5f",
  unknown: "#69736c",
};

const filterable = ["open", "in_progress", "resolved"] as const;

const NARROW = "(max-width: 760px)";
function subscribeNarrow(callback: () => void) {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

/** Keep the country clear of the side panel on wide screens. */
function fitPadding() {
  const wide = typeof window !== "undefined" && window.innerWidth > 760;
  return { paddingTopLeft: [wide ? 380 : 20, 20] as [number, number], paddingBottomRight: [20, wide ? 20 : 220] as [number, number] };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

/** Spread reports that share one spot (e.g. several placed at a city centre) so each pin can be tapped. */
function spread(points: FullMapPoint[]) {
  const seen = new Map<string, number>();
  return points.map((point) => {
    const key = `${point.latitude.toFixed(4)},${point.longitude.toFixed(4)}`;
    const index = seen.get(key) ?? 0;
    seen.set(key, index + 1);
    if (index === 0) return point;
    const angle = index * 2.4;
    const radius = 0.0016 * Math.sqrt(index);
    return { ...point, latitude: point.latitude + radius * Math.sin(angle), longitude: point.longitude + radius * Math.cos(angle) };
  });
}

export default function FullMap({ points, unplaced = 0, cities, t, locale }: { points: FullMapPoint[]; unplaced?: number; cities: JumpCity[]; t: Pick<Dictionary, "map" | "status" | "reports" | "home">; locale: Locale }) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Map<string, CircleMarker>>(new Map());
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState<Record<(typeof filterable)[number], boolean>>({ open: true, in_progress: true, resolved: true });
  const [inView, setInView] = useState<string[]>([]);
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const [userListOpen, setListOpen] = useState<boolean | null>(null);
  // On phones the list starts folded so the map stays visible.
  const listOpen = userListOpen ?? !narrow;
  const [locating, setLocating] = useState(false);

  const placed = useMemo(() => spread(points), [points]);
  const shown = useMemo(() => placed.filter((point) => point.status === "unknown" || visible[point.status]), [placed, visible]);
  const counts = useMemo(() => {
    const result = { open: 0, in_progress: 0, resolved: 0 };
    for (const point of points) if (point.status in result) result[point.status as keyof typeof result] += 1;
    return result;
  }, [points]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !container.current || mapRef.current) return;
      const map = L.map(container.current, { zoomControl: false, scrollWheelZoom: true, worldCopyJump: true, minZoom: 3 });
      L.control.zoom({ position: "bottomright" }).addTo(map);
      // OpenStreetMap's own tiles: no API key needed (CARTO started asking for one).
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        className: "cityeye-tiles",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      map.fitBounds(macedoniaBounds, fitPadding());
      mapRef.current = map;
      setReady(true);
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Draw the pins that match the filters, and keep the "in view" list current.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    let cancelled = false;
    let cleanup = () => {};
    import("leaflet").then((L) => {
      if (cancelled) return;
      for (const marker of markersRef.current.values()) marker.remove();
      markersRef.current.clear();
      for (const point of shown) {
        const marker = L.circleMarker([point.latitude, point.longitude], {
          radius: 9,
          color: "#ffffff",
          weight: 2.5,
          fillColor: statusColor[point.status],
          fillOpacity: point.approximate ? 0.55 : 1,
          dashArray: point.approximate ? "3 3" : undefined,
        });
        marker.bindPopup(
          `<div class="map-popup"><span class="map-popup-status" style="--dot:${statusColor[point.status]}">${escapeHtml(point.statusLabel)}</span>` +
            `<strong>${escapeHtml(point.title)}</strong><small>${escapeHtml(point.meta)}</small>` +
            (point.approximate ? `<small><em>${escapeHtml(t.map.approximate)}</em></small>` : "") +
            `<a href="/reports/${encodeURIComponent(point.id)}">${escapeHtml(t.home.viewReport)} →</a></div>`,
        );
        marker.addTo(map);
        markersRef.current.set(point.id, marker);
      }
      const update = () => {
        const bounds = map.getBounds();
        setInView(shown.filter((point) => bounds.contains([point.latitude, point.longitude])).map((point) => point.id));
      };
      update();
      map.on("moveend", update);
      cleanup = () => map.off("moveend", update);
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [ready, shown, t]);

  function jump(city: JumpCity | null) {
    const map = mapRef.current;
    if (!map) return;
    if (city) map.flyTo(city.center, 13, { duration: 0.8 });
    else map.flyToBounds(macedoniaBounds, { ...fitPadding(), duration: 0.8 });
  }

  function focus(point: FullMapPoint) {
    const map = mapRef.current;
    const marker = markersRef.current.get(point.id);
    if (!map || !marker) return;
    map.flyTo([point.latitude, point.longitude], Math.max(map.getZoom(), 15), { duration: 0.6 });
    map.once("moveend", () => marker.openPopup());
  }

  function locate() {
    const map = mapRef.current;
    if (!map || !("geolocation" in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        map.flyTo([position.coords.latitude, position.coords.longitude], 15, { duration: 0.8 });
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const inViewPoints = shown.filter((point) => inView.includes(point.id));

  return (
    <div className={styles.stage}>
      <div ref={container} className={styles.canvas} role="region" aria-label={t.map.mapLabel} />
      {!ready && <p className={styles.loading}>{t.map.loading}</p>}

      <button type="button" className={styles.locate} onClick={locate} aria-label={t.map.locateMe} title={t.map.locateMe} disabled={locating}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" fill="currentColor" /></svg>
      </button>

      <aside className={styles.panel} data-open={listOpen}>
        <div className={styles.panelHead}>
          <div>
            <span className={styles.eyebrow}>{t.map.eyebrow}</span>
            <h1 id="map-title">{t.map.title}</h1>
          </div>
          <button type="button" className={styles.toggle} onClick={() => setListOpen(!listOpen)} aria-expanded={listOpen}>
            {listOpen ? t.map.hideList : t.map.showList}
          </button>
        </div>

        <div className={styles.filters} role="group" aria-label={t.map.filterStatus}>
          {filterable.map((key) => (
            <button
              key={key}
              type="button"
              className={styles.filter}
              data-status={key}
              aria-pressed={visible[key]}
              onClick={() => setVisible((current) => ({ ...current, [key]: !current[key] }))}
            >
              <span className={styles.dot} data-status={key} aria-hidden="true" />
              {t.status[key]} <b>{counts[key]}</b>
            </button>
          ))}
        </div>

        <div className={styles.jump}>
          <span>{t.map.jumpTo}</span>
          <div className={styles.jumpList}>
            <button type="button" onClick={() => jump(null)}>{t.map.wholeCountry}</button>
            {cities.map((city) => (
              <button type="button" key={city.key} onClick={() => jump(city)}>{city.label}</button>
            ))}
          </div>
        </div>

        {listOpen && (
          <div className={styles.list}>
            <p className={styles.count}>
              {points.length === 0 ? (unplaced > 0 ? plural(locale, unplaced, t.map.notShown) : t.map.empty) : inViewPoints.length === 0 ? t.map.noneInView : plural(locale, inViewPoints.length, t.map.inView)}
            </p>
            <ul>
              {inViewPoints.slice(0, 50).map((point) => (
                <li key={point.id}>
                  <button type="button" onClick={() => focus(point)}>
                    <span className={styles.dot} data-status={point.status} aria-hidden="true" />
                    <span className={styles.itemText}>
                      <strong>{point.title}</strong>
                      <small>{point.meta}</small>
                    </span>
                  </button>
                  <Link href={`/reports/${encodeURIComponent(point.id)}`} aria-label={fill(t.reports.viewAria, { title: point.title })}>→</Link>
                </li>
              ))}
            </ul>
            {points.length > 0 && unplaced > 0 && <p className={styles.count}>{plural(locale, unplaced, t.map.notShown)}</p>}
          </div>
        )}
      </aside>
    </div>
  );
}
