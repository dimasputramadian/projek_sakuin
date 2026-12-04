"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BULAN_SINGKAT } from "@/lib/format";
import type {
  AnalyticsDailyPoint,
  AnalyticsMonthlyPoint,
} from "@/types/database";

const AXIS_COLOR = "#6E5E56";
const GRID_COLOR = "#E2D5C5";

function formatDayLabel(value: string): string {
  const [year, month, day] = value.split("-");
  const monthIndex = Number(month) - 1;
  const monthLabel =
    monthIndex >= 0 && monthIndex < BULAN_SINGKAT.length
      ? BULAN_SINGKAT[monthIndex]
      : month;
  return `${Number(day)} ${monthLabel ?? ""} ${year?.slice(2) ?? ""}`.trim();
}

function formatMonthLabel(value: string): string {
  const [year, month] = value.split("-");
  const monthIndex = Number(month) - 1;
  const monthLabel =
    monthIndex >= 0 && monthIndex < BULAN_SINGKAT.length
      ? BULAN_SINGKAT[monthIndex]
      : month;
  return `${monthLabel} ${year?.slice(2) ?? ""}`.trim();
}

export function AnalyticsDailyChart({
  data,
}: {
  data: AnalyticsDailyPoint[];
}) {
  const chartData = data.map((item) => ({
    label: formatDayLabel(item.date),
    pageViews: item.page_views,
    visitors: item.unique_visitors,
  }));

  if (chartData.length === 0) {
    return (
      <div className="h-72 flex items-center justify-center text-sm text-[#6E5E56]">
        Belum ada data kunjungan pada periode ini.
      </div>
    );
  }

  return (
    <div
      className="h-72 w-full"
      role="img"
      aria-label="Grafik page view dan pengunjung unik harian"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="analyticsViews" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#9ACEC8" stopOpacity={0.85} />
              <stop offset="95%" stopColor="#9ACEC8" stopOpacity={0.08} />
            </linearGradient>
            <linearGradient id="analyticsVisitors" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#E99B35" stopOpacity={0.75} />
              <stop offset="95%" stopColor="#E99B35" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID_COLOR} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: AXIS_COLOR }}
            tickLine={false}
            axisLine={{ stroke: GRID_COLOR }}
            minTickGap={24}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: AXIS_COLOR }}
            tickLine={false}
            axisLine={{ stroke: GRID_COLOR }}
            width={48}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: "1px solid #241A16",
              fontSize: 12,
            }}
            labelStyle={{ fontWeight: 700, color: "#241A16" }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, color: AXIS_COLOR }}
            formatter={(value) =>
              value === "pageViews" ? "Page view" : "Pengunjung unik"
            }
          />
          <Area
            type="monotone"
            dataKey="pageViews"
            stroke="#2A7B6F"
            strokeWidth={2}
            fill="url(#analyticsViews)"
            name="pageViews"
          />
          <Area
            type="monotone"
            dataKey="visitors"
            stroke="#E99B35"
            strokeWidth={2}
            fill="url(#analyticsVisitors)"
            name="visitors"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AnalyticsMonthlyChart({
  data,
}: {
  data: AnalyticsMonthlyPoint[];
}) {
  const chartData = data.map((item) => ({
    label: formatMonthLabel(item.month),
    pageViews: item.page_views,
    visitors: item.unique_visitors,
  }));

  if (chartData.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-[#6E5E56]">
        Belum ada data bulanan.
      </div>
    );
  }

  return (
    <div
      className="h-64 w-full"
      role="img"
      aria-label="Grafik page view bulanan 12 bulan terakhir"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={GRID_COLOR} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: AXIS_COLOR }}
            tickLine={false}
            axisLine={{ stroke: GRID_COLOR }}
            minTickGap={12}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: AXIS_COLOR }}
            tickLine={false}
            axisLine={{ stroke: GRID_COLOR }}
            width={48}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: "1px solid #241A16",
              fontSize: 12,
            }}
            labelStyle={{ fontWeight: 700, color: "#241A16" }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, color: AXIS_COLOR }}
            formatter={(value) =>
              value === "pageViews" ? "Page view" : "Pengunjung unik"
            }
          />
          <Bar
            dataKey="pageViews"
            fill="#9ACEC8"
            stroke="#241A16"
            strokeWidth={1}
            radius={[6, 6, 0, 0]}
            name="pageViews"
          />
          <Bar
            dataKey="visitors"
            fill="#E99B35"
            stroke="#241A16"
            strokeWidth={1}
            radius={[6, 6, 0, 0]}
            name="visitors"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
