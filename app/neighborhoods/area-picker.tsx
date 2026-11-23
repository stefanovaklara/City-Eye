"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import MacedoniaMap from "@/app/components/macedonia-map";
import { plural, type Dictionary, type Locale } from "@/lib/dictionaries";
import styles from "./neighborhoods.module.css";

export type PickerArea = { slug: string; label: string; other: string; group: "skopje" | "cities" | "other"; count: number };

type Tab = "all" | "skopje" | "cities";

export default function AreaPicker({ areas, t, locale }: { areas: PickerArea[]; t: Pick<Dictionary, "home" | "categories" | "community">; locale: Locale }) {
  const c = t.community;
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [hovered, setHovered] = useState<string | null>(null);

  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(locale);
    return areas
      .filter((area) => tab === "all" || area.group === tab || (tab === "cities" && area.group === "other"))
      .filter((area) => !needle || area.label.toLocaleLowerCase(locale).includes(needle) || area.other.toLocaleLowerCase(locale).includes(needle))
      .sort((a, b) => (a.group === "other" ? 1 : 0) - (b.group === "other" ? 1 : 0) || b.count - a.count);
  }, [areas, query, tab, locale]);

  const active = areas.filter((area) => area.count > 0).map((area) => area.slug);
  const tabs: { key: Tab; label: string }[] = [
    { key: "all", label: c.tabAll },
    { key: "skopje", label: c.skopjeHeading },
    { key: "cities", label: c.citiesHeading },
  ];

  return (
    <div className={styles.picker}>
      <div className={styles.mapSide}>
        <MacedoniaMap locale={locale} t={{ home: t.home, categories: t.categories }} mode="neighborhoods" highlight={hovered} active={active} title={c.pickTitle} hint={c.pickHint} />
      </div>
      <div className={styles.listSide}>
        <input
          className={styles.search}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={c.searchPlaceholder}
          aria-label={c.searchPlaceholder}
        />
        <div className={styles.tabs} role="tablist">
          {tabs.map((item) => (
            <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} onClick={() => setTab(item.key)}>
              {item.label}
            </button>
          ))}
        </div>
        {visible.length === 0 ? (
          <p className={styles.noMatch}>{c.noMatch}</p>
        ) : (
          <ul className={styles.rows}>
            {visible.map((area) => (
              <li key={area.slug}>
                <Link
                  href={`/neighborhoods/${area.slug}`}
                  className={styles.row}
                  data-active={area.count > 0 || undefined}
                  onMouseEnter={() => setHovered(area.slug)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(area.slug)}
                  onBlur={() => setHovered(null)}
                >
                  <span className={styles.rowName}>{area.label}</span>
                  <span className={styles.rowMeta}>{area.count > 0 ? plural(locale, area.count, c.conversations) : c.quiet}</span>
                  <span className={styles.rowArrow} aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
