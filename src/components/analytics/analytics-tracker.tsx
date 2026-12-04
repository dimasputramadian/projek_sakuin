"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  ANALYTICS_DEDUPE_WINDOW_MS,
  ANALYTICS_LAST_EVENT_STORAGE_KEY,
  isAnalyticsPathAllowed,
} from "@/lib/analytics";

function shouldSkipDuplicate(path: string): boolean {
  try {
    const stored = window.sessionStorage.getItem(
      ANALYTICS_LAST_EVENT_STORAGE_KEY
    );
    if (!stored) return false;

    const parsed = JSON.parse(stored) as {
      path?: unknown;
      at?: unknown;
    };

    if (parsed.path !== path || typeof parsed.at !== "number") {
      return false;
    }

    return Date.now() - parsed.at < ANALYTICS_DEDUPE_WINDOW_MS;
  } catch {
    return false;
  }
}

function markTracked(path: string) {
  try {
    window.sessionStorage.setItem(
      ANALYTICS_LAST_EVENT_STORAGE_KEY,
      JSON.stringify({ path, at: Date.now() })
    );
  } catch {
    // Abaikan bila sessionStorage tidak tersedia.
  }
}

export function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || !isAnalyticsPathAllowed(pathname)) {
      return;
    }

    if (shouldSkipDuplicate(pathname)) {
      return;
    }

    markTracked(pathname);

    void fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => {
      // Tracking tidak boleh memunculkan error ke pengguna.
    });
  }, [pathname]);

  return null;
}
