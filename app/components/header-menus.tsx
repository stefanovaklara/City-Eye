"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/** Closes a popover on outside click or Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) close();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

export function LanguageMenu({ label, current, children }: { label: string; current: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const id = useId();
  return (
    <div className="lang-menu" ref={ref} onSubmit={() => setOpen(false)}>
      <button type="button" className="lang-toggle" aria-expanded={open} aria-controls={id} aria-label={label} onClick={() => setOpen((value) => !value)}>
        {current} <span aria-hidden="true">▾</span>
      </button>
      <div className="lang-popover" id={id} hidden={!open}>
        {children}
      </div>
    </div>
  );
}

export type MenuLink = { href: string; label: string; current?: boolean };

export function MobileMenu({ links, openLabel, closeLabel, children }: { links: MenuLink[]; openLabel: string; closeLabel: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const id = useId();
  return (
    <div className="mobile-menu" ref={ref} onSubmit={() => setOpen(false)}>
      <button type="button" className="menu-toggle" aria-expanded={open} aria-controls={id} aria-label={open ? closeLabel : openLabel} onClick={() => setOpen((value) => !value)}>
        <span aria-hidden="true">{open ? "✕" : "☰"}</span>
      </button>
      <div className="menu-panel" id={id} hidden={!open}>
        <nav aria-label={openLabel}>
          {links.map((link) => (
            <Link key={link.href} href={link.href} aria-current={link.current ? "page" : undefined} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="menu-lang">{children}</div>
      </div>
    </div>
  );
}
