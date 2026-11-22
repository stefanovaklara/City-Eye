"use client";

import Link from "next/link";
import { useState } from "react";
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

export default function MacedoniaMap({ locale, t }: { locale: Locale; t: Dictionary }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [citySlug, setCitySlug] = useState<string | null>(null);

  const cityLabel = citySlug ? areaName(citySlug, locale) : "";
  // Reports store a free-text location, so Skopje's municipalities are browsed as "Skopje".
  const browseCity = findArea(citySlug)?.parent === "skopje" ? (locale === "mk" ? "Скопје" : "Skopje") : cityLabel;

  return (
    <div className="citymap" aria-label={t.home.pickerAria}>
      {!citySlug ? (
        <>
          <div className="citymap-head">
            <span className="citymap-step">{t.home.pickerCityStep}</span>
            <span className="citymap-hint">{t.home.pickerCityHint}</span>
          </div>
          <svg className="citymap-svg" viewBox={MAP_VIEW_BOX} role="img" aria-label={t.home.pickerCityStep}>
            {macedoniaRegions.map((region) => {
              const isInteractive = Boolean(region.slug);
              const isHovered = isInteractive && hovered === region.slug;
              return (
                <path
                  key={region.hasc}
                  d={region.path}
                  className={`citymap-region${isInteractive ? " is-live" : " is-muted"}${isHovered ? " is-hovered" : ""}`}
                  onMouseEnter={isInteractive ? () => setHovered(region.slug) : undefined}
                  onMouseLeave={isInteractive ? () => setHovered((current) => (current === region.slug ? null : current)) : undefined}
                  onFocus={isInteractive ? () => setHovered(region.slug) : undefined}
                  onBlur={isInteractive ? () => setHovered((current) => (current === region.slug ? null : current)) : undefined}
                  onClick={isInteractive ? () => setCitySlug(region.slug) : undefined}
                  tabIndex={isInteractive ? 0 : -1}
                  role={isInteractive ? "button" : undefined}
                  aria-label={isInteractive && region.slug ? areaName(region.slug, locale) : undefined}
                />
              );
            })}
          </svg>
          {hovered && (
            <div className="citymap-tag" aria-hidden="true">{areaName(hovered, locale)}</div>
          )}
        </>
      ) : (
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
