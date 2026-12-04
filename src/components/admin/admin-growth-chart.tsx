"use client";

import dynamic from "next/dynamic";
import { ChartLoading } from "@/components/chart-loading";

/**
 * Recharts di-lazy-load (code splitting + ssr:false) agar tidak memblokir
 * render awal; tinggi placeholder dipesan untuk mencegah CLS.
 */
export const AdminGrowthChart = dynamic(
  () =>
    import("./admin-growth-chart-impl").then((m) => m.AdminGrowthChart),
  {
    ssr: false,
    loading: () => <ChartLoading heightClass="h-72" />,
  }
);
