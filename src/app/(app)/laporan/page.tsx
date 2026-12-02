import type { Metadata } from "next";
import { ReportsClient } from "@/components/laporan/reports-client";

export const metadata: Metadata = {
  title: "Laporan Keuangan",
};

export default function LaporanPage() {
  return <ReportsClient />;
}
