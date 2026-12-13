"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { areaName, findArea } from "@/lib/community";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { fill } from "@/lib/dictionaries";
import { categoryOrder, type CategoryKey } from "@/lib/reports";
import { MAP_VIEW_BOX, macedoniaRegions } from "@/lib/macedonia-map-data";

const categoryIcon: Record<CategoryKey, string> = {
  roads: "🛣",
  lighting: "💡",
  waste: "🗑",
  parks: "🌳",
  water: "💧",
  other: "📍",
};

const categoryTone: Record<CategoryKey, "coral" | "gold" | "green" | "blue" | "gray"> = {
  roads: "coral",
  lighting: "gold",
  waste: "green",
  parks: "green",
  water: "blue",
  other: "gray",
};

const [VB_W, VB_H] = MAP_VIEW_BOX.split(" ").slice(2).map(Number);
const MAX_ZOOM = 8;
type View = { x: number; y: number; w: number; h: number };
const FULL: View = { x: 0, y: 0, w: VB_W, h: VB_H };

/** Keep the view inside the country and between 1× and MAX_ZOOM×. */
function clampView(view: View): View {
  const w = Math.min(VB_W, Math.max(VB_W / MAX_ZOOM, view.w));
  const h = (w / VB_W) * VB_H;
  return { w, h, x: Math.min(VB_W - w, Math.max(0, view.x)), y: Math.min(VB_H - h, Math.max(0, view.y)) };
}

function zoomAt(view: View, factor: number, cx: number, cy: number): View {
  const w = view.w / factor;
  const h = view.h / factor;
  return clampView({ w, h, x: cx - ((cx - view.x) / view.w) * w, y: cy - ((cy - view.y) / view.h) * h });
}

/** The inner city: big outer municipalities (Saraj, Gjorče Petrov, Gazi Baba) stay reachable by panning. */
const SKOPJE_CORE = ["centar", "karposh", "aerodrom", "kisela-voda", "chair", "butel"];

/** Bounding box of Skopje's inner municipalities, read from the path data. */
function skopjeView(): View {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const region of macedoniaRegions) {
    if (!region.slug || !SKOPJE_CORE.includes(region.slug)) continue;
    for (const [, x, y] of region.path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)) {
      minX = Math.min(minX, Number(x)); maxX = Math.max(maxX, Number(x));
      minY = Math.min(minY, Number(y)); maxY = Math.max(maxY, Number(y));
    }
  }
  const pad = 4;
  const w = Math.max(maxX - minX + pad * 2, ((maxY - minY + pad * 2) * VB_W) / VB_H);
  const h = (w / VB_W) * VB_H;
  return clampView({ w, h, x: (minX + maxX) / 2 - w / 2, y: (minY + maxY) / 2 - h / 2 });
}

export type MapLabels = Pick<Dictionary, "home" | "categories">;

export default function MacedoniaMap({
  locale,
  t,
  mode = "report",
  highlight = null,
  active = [],
  onHover,
  title,
  hint,
}: {
  locale: Locale;
  /** Only the strings the map needs, so the page doesn't ship the whole dictionary to the browser. */
  t: MapLabels;
  /** "report": pick a city, then a problem. "neighborhoods": open that area's conversations. */
  mode?: "report" | "neighborhoods";
  /** An area highlighted from outside (e.g. hovering it in a list). */
  highlight?: string | null;
  /** Areas with activity get a stronger tint. */
  active?: string[];
  onHover?: (slug: string | null) => void;
  title?: string;
  hint?: string;
}) {
  const router = useRouter();
  const [hoveredInside, setHoveredInside] = useState<string | null>(null);
  const [citySlug, setCitySlug] = useState<string | null>(null);
  const hovered = hoveredInside ?? highlight;
  const setHovered = (next: string | null) => {
    setHoveredInside(next);
    onHover?.(next);
  };
  const leave = (slug: string | null) => {
    if (hoveredInside === slug) setHovered(null);
  };
  const choose = (slug: string) => {
    if (dragged.current) return;
    if (mode === "neighborhoods") router.push(`/neighborhoods/${slug}`);
    else setCitySlug(slug);
  };

  // Zoom and pan: buttons, mouse wheel, drag, and pinch on touch screens.
  const svgRef = useRef<SVGSVGElement>(null);
  const [view, setView] = useState<View>(FULL);
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragged = useRef(false);
  const start = useRef<{ view: View; x: number; y: number; dist: number } | null>(null);
  const skopje = useMemo(() => skopjeView(), []);
  const zoomed = view.w < VB_W - 0.5;

  const toMap = (clientX: number, clientY: number, from: View) => {
    const rect = svgRef.current!.getBoundingClientRect();
    // The SVG keeps its aspect ratio (xMidYMid meet), so one scale fits both axes.
    const scale = Math.min(rect.width / from.w, rect.height / from.h);
    const offX = (rect.width - from.w * scale) / 2;
    const offY = (rect.height - from.h * scale) / 2;
    return { x: from.x + (clientX - rect.left - offX) / scale, y: from.y + (clientY - rect.top - offY) / scale, scale };
  };

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      const current = viewRef.current;
      const zoomingOut = event.deltaY > 0;
      // At full size, let the page scroll on.
      if (zoomingOut && current.w >= VB_W - 0.5) return;
      event.preventDefault();
      const point = toMap(event.clientX, event.clientY, current);
      const next = zoomAt(current, zoomingOut ? 1 / 1.25 : 1.25, point.x, point.y);
      viewRef.current = next;
      setView(next);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  });

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    dragged.current = false;
    const all = [...pointers.current.values()];
    const dist = all.length === 2 ? Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y) : 0;
    const cx = all.reduce((sum, p) => sum + p.x, 0) / all.length;
    const cy = all.reduce((sum, p) => sum + p.y, 0) / all.length;
    start.current = { view: viewRef.current, x: cx, y: cy, dist };
  };

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.has(event.pointerId) || !start.current) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const all = [...pointers.current.values()];
    const cx = all.reduce((sum, p) => sum + p.x, 0) / all.length;
    const cy = all.reduce((sum, p) => sum + p.y, 0) / all.length;
    if (!dragged.current && Math.hypot(cx - start.current.x, cy - start.current.y) < 5 && all.length < 2) return;
    if (!dragged.current) {
      dragged.current = true;
      svgRef.current?.setPointerCapture(event.pointerId);
    }
    const base = start.current.view;
    let next = base;
    if (all.length === 2 && start.current.dist > 0) {
      const dist = Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y);
      const anchor = toMap(start.current.x, start.current.y, base);
      next = zoomAt(base, dist / start.current.dist, anchor.x, anchor.y);
    }
    if (next.w >= VB_W - 0.5 && all.length < 2) return; // nothing to pan at full size
    const { scale } = toMap(cx, cy, next);
    const moved = clampView({ ...next, x: next.x - (cx - start.current.x) / scale, y: next.y - (cy - start.current.y) / scale });
    viewRef.current = moved;
    setView(moved);
  };

  const onPointerUp = (event: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(event.pointerId);
    start.current = null;
    if (pointers.current.size > 0) {
      const all = [...pointers.current.values()];
      start.current = { view: viewRef.current, x: all[0].x, y: all[0].y, dist: 0 };
    }
    // Let the click that ends a drag be ignored, then accept clicks again.
    window.setTimeout(() => {
      if (pointers.current.size === 0) dragged.current = false;
    }, 0);
  };

  const zoomBy = (factor: number) => setView((current) => zoomAt(current, factor, current.x + current.w / 2, current.y + current.h / 2));

  const cityLabel = citySlug ? areaName(citySlug, locale) : "";
  // Reports store a free-text location, so Skopje's municipalities are browsed as "Skopje".
  const browseCity = findArea(citySlug)?.parent === "skopje" ? (locale === "mk" ? "Скопје" : "Skopje") : cityLabel;

  return (
    <div className="citymap" aria-label={t.home.pickerAria}>
      {/* The map stays in place (hidden) while picking a problem, so the card keeps its height and nothing jumps. */}
      <div className="citymap-mapview" inert={Boolean(citySlug)} aria-hidden={citySlug ? true : undefined} style={citySlug ? { visibility: "hidden" } : undefined}>
          <div className="citymap-head">
            <span className="citymap-step">{title ?? t.home.pickerCityStep}</span>
            <span className="citymap-hint">{hint ?? t.home.pickerCityHint}</span>
          </div>
          <div className="citymap-stage">
          <svg
            ref={svgRef}
            className={`citymap-svg${zoomed ? " is-zoomed" : ""}`}
            viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
            role="group"
            aria-label={title ?? t.home.pickerCityStep}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {macedoniaRegions.map((region) => {
              const isInteractive = Boolean(region.slug);
              const isHovered = isInteractive && hovered === region.slug;
              return (
                <path
                  key={region.hasc}
                  d={region.path}
                  className={`citymap-region${isInteractive ? " is-live" : " is-muted"}${isHovered ? " is-hovered" : ""}${region.slug && active.includes(region.slug) ? " is-active" : ""}`}
                  onMouseEnter={isInteractive ? () => setHovered(region.slug) : undefined}
                  onMouseLeave={isInteractive ? () => leave(region.slug) : undefined}
                  onFocus={isInteractive ? () => setHovered(region.slug) : undefined}
                  onBlur={isInteractive ? () => leave(region.slug) : undefined}
                  onClick={isInteractive && region.slug ? () => choose(region.slug!) : undefined}
                  onKeyDown={
                    isInteractive && region.slug
                      ? (event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            choose(region.slug!);
                          }
                        }
                      : undefined
                  }
                  tabIndex={isInteractive ? 0 : -1}
                  role={isInteractive ? "button" : undefined}
                  aria-label={isInteractive && region.slug ? areaName(region.slug, locale) : undefined}
                />
              );
            })}
          </svg>
          <div className="citymap-zoom">
            <button type="button" className="citymap-skopje" aria-pressed={Math.abs(view.w - skopje.w) < 1} onClick={() => setView(Math.abs(view.w - skopje.w) < 1 ? FULL : skopje)}>
              {Math.abs(view.w - skopje.w) < 1 ? t.home.zoomCountry : t.home.zoomSkopje}
            </button>
            <button type="button" onClick={() => zoomBy(1.5)} aria-label={t.home.zoomIn} disabled={view.w <= VB_W / MAX_ZOOM + 0.5}>+</button>
            <button type="button" onClick={() => zoomBy(1 / 1.5)} aria-label={t.home.zoomOut} disabled={!zoomed}>−</button>
          </div>
          </div>
          {hovered && !citySlug && (
            <div className="citymap-tag" aria-hidden="true">{areaName(hovered, locale)}</div>
          )}
      </div>
      {citySlug && (
        <div className="citymap-categories">
          <div className="citymap-head">
            <button type="button" className="citymap-back" onClick={() => setCitySlug(null)}>{t.home.pickerBack}</button>
          </div>
          <div className="citymap-head">
            <span className="citymap-step">{t.home.pickerCategoryStep}</span>
            <span className="citymap-hint">{fill(t.home.pickerCategoryHint, { city: cityLabel })}</span>
          </div>
          <div className="citymap-grid">
            {categoryOrder.map((key) => (
              <Link
                key={key}
                href={`/report?city=${encodeURIComponent(citySlug)}&category=${key}`}
                className={`citymap-chip tone-${categoryTone[key]}`}
              >
                <span className="citymap-chip-icon" aria-hidden="true">{categoryIcon[key]}</span>
                <span>{t.categories[key]}</span>
              </Link>
            ))}
          </div>
          <Link className="citymap-browse" href={`/reports?q=${encodeURIComponent(browseCity)}`}>
            {fill(t.home.pickerBrowse, { city: browseCity })}
          </Link>
        </div>
      )}
    </div>
  );
}
