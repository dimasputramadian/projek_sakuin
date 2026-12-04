"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatRupiah, formatRupiahSingkat } from "@/lib/format";

export interface WeeklyCashflowPoint {
  name: string;
  pemasukan: number;
  pengeluaran: number;
}

/**
 * Grafik arus kas mingguan. Komponen ini di-lazy-load dari dashboard
 * agar bundle Recharts tidak memblokir render awal.
 */
export default function WeeklyCashflowChart({
  data,
  hideBalances,
}: {
  data: WeeklyCashflowPoint[];
  hideBalances: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2D5C5" />
        <XAxis
          dataKey="name"
          tick={{ fill: "#6E5E56", fontSize: 12 }}
          axisLine={{ stroke: "#E2D5C5" }}
          tickLine={false}
        />
        <YAxis
          tickFormatter={(v) =>
            hideBalances ? "••" : formatRupiahSingkat(Number(v))
          }
          tick={{ fill: "#6E5E56", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          formatter={(value) => formatRupiah(Number(value), hideBalances)}
          contentStyle={{
            backgroundColor: "#FAF2E8",
            borderColor: "#241A16",
            borderRadius: "8px",
            fontSize: "12px",
          }}
        />
        <Bar dataKey="pemasukan" name="Pemasukan" fill="#9ACEC8" radius={[4, 4, 0, 0]} />
        <Bar dataKey="pengeluaran" name="Pengeluaran" fill="#E99B35" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
