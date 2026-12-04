"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  ANALYTICS_DEDUPE_WINDOW_MS,
  ANALYTICS_LAST_EVENT_STORAGE_KEY,
  ANALYTICS_VISITOR_STORAGE_KEY,
  isAnalyticsPathAllowed,
} from "@/lib/analytics";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function createVisitorId(): string | null {
  if (
    typeof crypto === "undefined" ||
    typeof crypto.randomUUID !== "function"
  ) {
    return null;
  }

  try {
    return crypto.randomUUID();
  } catch {
    return null;
  }
}

function getVisitorId(): string | null {
  try {
    const stored = window.localStorage.getItem(
      ANALYTICS_VISITOR_STORAGE_KEY
    );

    if (stored && UUID_PATTERN.test(stored)) {
      return stored;
    }

    const created = createVisitorId();
    if (!created) return null;

    window.localStorage.setItem(ANALYTICS_VISITOR_STORAGE_KEY, created);
    return created;
  } catch {
    // localStorage bisa diblokir (mode privat/izin browser). Tracking opsional.
    return null;
  }
}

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

    const visitorId = getVisitorId();
    if (!visitorId) return;

    markTracked(pathname);

    void fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname, visitor_id: visitorId }),
      keepalive: true,
    }).catch(() => {
      // Tracking tidak boleh memunculkan error ke pengguna.
    });
  }, [pathname]);

  return null;
}
