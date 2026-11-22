"use client";

import { useEffect, useState } from "react";

type Labels = { installTitle: string; installText: string; install: string; later: string; offlineBanner: string };
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const DISMISS_KEY = "cityeye-install-dismissed";

function recentlyDismissed() {
  try {
    const value = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    return Date.now() - value < 1000 * 60 * 60 * 24 * 30;
  } catch {
    return false;
  }
}

/** Registers the service worker, offers "install" where the browser supports it and shows an offline note. */
export default function Pwa({ labels }: { labels: Labels }) {
  const [installEvent, setInstallEvent] = useState<InstallPrompt | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let registration: ServiceWorkerRegistration | undefined;
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((reg) => {
          registration = reg;
        })
        .catch(() => {});
    }

    // Keep the installed app current: when it comes back to the foreground, look for a newer deployment.
    const buildId = process.env.NEXT_PUBLIC_BUILD_ID;
    let lastCheck = 0;
    let reloading = false;
    const checkForUpdate = async () => {
      if (reloading || document.visibilityState !== "visible" || !navigator.onLine) return;
      if (Date.now() - lastCheck < 60_000) return;
      lastCheck = Date.now();
      registration?.update().catch(() => {});
      if (!buildId) return;
      try {
        const response = await fetch(`/version?t=${Date.now()}`, { cache: "no-store" });
        const { v } = (await response.json()) as { v?: string };
        if (v && v !== buildId) {
          reloading = true;
          window.location.reload();
        }
      } catch {}
    };
    const updateTimer = window.setInterval(checkForUpdate, 5 * 60_000);
    document.addEventListener("visibilitychange", checkForUpdate);
    window.addEventListener("focus", checkForUpdate);
    const onPrompt = (event: Event) => {
      event.preventDefault();
      if (!recentlyDismissed()) setInstallEvent(event as InstallPrompt);
    };
    const onInstalled = () => setInstallEvent(null);
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.clearInterval(updateTimer);
      document.removeEventListener("visibilitychange", checkForUpdate);
      window.removeEventListener("focus", checkForUpdate);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice.catch(() => null);
    setInstallEvent(null);
  }

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
    setInstallEvent(null);
  }

  return (
    <>
      {offline && <p className="offline-banner" role="status">{labels.offlineBanner}</p>}
      {installEvent && (
        <div className="install-card" role="dialog" aria-label={labels.installTitle}>
          <span className="install-icon" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static icon */}
            <img src="/icons/icon-192.png" alt="" width={44} height={44} />
          </span>
          <div>
            <strong>{labels.installTitle}</strong>
            <p>{labels.installText}</p>
          </div>
          <div className="install-actions">
            <button type="button" className="install-later" onClick={dismiss}>{labels.later}</button>
            <button type="button" className="install-go" onClick={install}>{labels.install}</button>
          </div>
        </div>
      )}
    </>
  );
}
