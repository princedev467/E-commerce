"use client";

import { useEffect, useState } from "react";
import { STORE } from "@/lib/store";

/** The browser's install prompt event (not in the standard TS lib yet). */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISSED_KEY = "shopsphere-install-dismissed-at";
const DISMISS_FOR_MS = 30 * 24 * 60 * 60 * 1000; // ask again after 30 days

/**
 * "Install app" button for the footer. It only appears when the browser
 * says the store is installable (beforeinstallprompt) and the shopper
 * has not dismissed it recently; once installed (or on browsers without
 * the prompt, e.g. iOS Safari) it renders nothing. The dismissal is
 * kept on the device only — no account or database involved.
 */
export default function InstallAppButton() {
  const [promptEvent, setPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const dismissedAt = Number(localStorage.getItem(DISMISSED_KEY) ?? 0);
    if (Date.now() - dismissedAt < DISMISS_FOR_MS) return;

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setPromptEvent(null);
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!promptEvent) return null;

  async function install() {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === "dismissed") {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    }
    setPromptEvent(null);
  }

  function dismiss() {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    setPromptEvent(null);
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={install}
        className="rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-500"
      >
        Install {STORE.name} app
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss install prompt"
        className="rounded-lg px-2 py-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
      >
        Not now
      </button>
    </span>
  );
}
