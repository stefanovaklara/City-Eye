"use client";

import { useEffect, useState } from "react";
import styles from "./details.module.css";

type CopyState = "idle" | "copied" | "failed";

export default function CopyLinkButton({ labels }: { labels: Record<CopyState, string> }) {
  const [state, setState] = useState<CopyState>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), 2200);
    return () => window.clearTimeout(timer);
  }, [state]);

  async function copyLink() {
    // Share the clean report URL, without one-off flags such as ?submitted=1.
    const url = `${window.location.origin}${window.location.pathname}`;
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <button className={styles.actionButton} type="button" onClick={copyLink} data-state={state}>
      <span aria-hidden="true">{state === "copied" ? "✓" : "⧉"}</span>
      <span aria-live="polite">{labels[state]}</span>
    </button>
  );
}
