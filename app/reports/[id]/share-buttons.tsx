"use client";

import { useSyncExternalStore } from "react";
import styles from "./details.module.css";

type Labels = { share: string; shareOn: string; shareByEmail: string };

const subscribe = () => () => {};

export default function ShareButtons({ url, text, labels }: { url: string; text: string; labels: Labels }) {
  const canShareNatively = useSyncExternalStore(subscribe, () => typeof navigator.share === "function", () => false);
  const message = `${text} ${url}`;
  const on = (network: string) => labels.shareOn.replace("{network}", network);

  const networks = [
    { name: "Viber", href: `viber://forward?text=${encodeURIComponent(message)}` },
    { name: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(message)}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { name: "X", href: `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` },
  ];

  return (
    <div className={styles.share}>
      <span className={styles.shareLabel}>{labels.share}</span>
      <div className={styles.shareLinks}>
        {canShareNatively && (
          <button
            type="button"
            className={styles.sharePill}
            onClick={() => navigator.share({ title: text, text, url }).catch(() => {})}
          >
            <span aria-hidden="true">↗</span> {labels.share}
          </button>
        )}
        {networks.map((network) => (
          <a key={network.name} className={styles.sharePill} href={network.href} target="_blank" rel="noopener noreferrer" aria-label={on(network.name)}>
            {network.name}
          </a>
        ))}
        <a className={styles.sharePill} href={`mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(message)}`} aria-label={labels.shareByEmail}>
          ✉
        </a>
      </div>
    </div>
  );
}
