"use client";

import dynamic from "next/dynamic";
import { ChartLoading } from "@/components/chart-loading";
import type {
  AnalyticsDailyPoint,
  AnalyticsMonthlyPoint,
} from "@/types/database";

/**
 * Recharts di-lazy-load (code splitting + ssr:false) agar tidak memblokir
 * render awal; tinggi placeholder dipesan untuk mencegah CLS.
 * UI & props identik dengan implementasi `analytics-charts-impl`.
 */
export const AnalyticsDailyChart = dynamic(
  () =>
    import("./analytics-charts-impl").then((m) => m.AnalyticsDailyChart),
  {
    ssr: false,
    loading: () => <ChartLoading heightClass="h-72" />,
  }
);

export const AnalyticsMonthlyChart = dynamic(
  () =>
    import("./analytics-charts-impl").then((m) => m.AnalyticsMonthlyChart),
  {
    ssr: false,
    loading: () => <ChartLoading heightClass="h-64" />,
  }
);

// Re-export tipe agar kompatibel.
export type { AnalyticsDailyPoint, AnalyticsMonthlyPoint };
