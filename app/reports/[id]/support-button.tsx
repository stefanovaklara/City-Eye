"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { plural, type Locale, type Plural } from "@/lib/dictionaries";
import { hasSupported, markSupported, supporterId } from "@/lib/supporter";
import { supportReport } from "./support-actions";
import styles from "./details.module.css";

type Labels = { button: string; hint: string; done: string; failed: string; count: Plural };

const subscribe = () => () => {};

export default function SupportButton({ reportId, initialCount, locale, labels }: { reportId: string; initialCount: number; locale: Locale; labels: Labels }) {
  const alreadyOnThisDevice = useSyncExternalStore(subscribe, () => hasSupported(reportId), () => false);
  const [result, setResult] = useState<"counted" | "already" | "failed" | null>(null);
  const [pending, startTransition] = useTransition();
  const supported = alreadyOnThisDevice || result === "counted" || result === "already";
  const count = initialCount + (result === "counted" ? 1 : 0);

  function support() {
    startTransition(async () => {
      const outcome = await supportReport(reportId, supporterId()).catch(() => "failed" as const);
      if (outcome !== "failed") markSupported(reportId);
      setResult(outcome);
    });
  }

  return (
    <div className={styles.support}>
      <button
        type="button"
        className={styles.supportButton}
        onClick={support}
        disabled={supported || pending}
        aria-pressed={supported}
        data-done={supported || undefined}
      >
        <span aria-hidden="true">{supported ? "✓" : "✋"}</span> {labels.button}
      </button>
      <div className={styles.supportCopy} aria-live="polite">
        <strong>{count > 0 ? plural(locale, count, labels.count) : labels.hint}</strong>
        {result === "counted" && <small>{labels.done}</small>}
        {result === "failed" && <small className={styles.supportError}>{labels.failed}</small>}
      </div>
    </div>
  );
}
