"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BULAN_SINGKAT } from "@/lib/format";
import type { AdminDashboardStats } from "@/types/database";

export function AdminGrowthChart({
  data,
}: {
  data: AdminDashboardStats["growth"];
}) {
  const chartData = data.map((item) => {
    const [year, month] = item.month.split("-");
    const monthIndex = Number(month) - 1;
    const label =
      monthIndex >= 0 && monthIndex < BULAN_SINGKAT.length
        ? `${BULAN_SINGKAT[monthIndex]} ${year?.slice(2) ?? ""}`
        : item.month;

    return {
      label,
      baru: item.new_users,
      total: item.total_users,
    };
  });

  return (
    <div
      className="h-72 w-full"
      role="img"
      aria-label="Grafik pertumbuhan pengguna 12 bulan terakhir"
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={chartData}
          margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#E2D5C5"
          />
          <XAxis
            dataKey="label"
            tick={{ fill: "#6E5E56", fontSize: 11 }}
            axisLine={{ stroke: "#E2D5C5" }}
            tickLine={false}
            minTickGap={12}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "#6E5E56", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value, name) => [
              Number(value).toLocaleString("id-ID"),
              name === "total" ? "Total pengguna" : "Pengguna baru",
            ]}
            contentStyle={{
              backgroundColor: "#FAF2E8",
              borderColor: "#241A16",
              borderRadius: "8px",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey="baru"
            name="Pengguna baru"
            fill="#E99B35"
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
          />
          <Line
            type="monotone"
            dataKey="total"
            name="Total pengguna"
            stroke="#241A16"
            strokeWidth={2}
            dot={{ r: 3, fill: "#9ACEC8", stroke: "#241A16", strokeWidth: 1.5 }}
            activeDot={{ r: 4 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
