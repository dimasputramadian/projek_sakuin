"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { usePrivacy } from "@/components/providers/privacy-provider";
import {
  BULAN_INDONESIA,
  BULAN_SINGKAT,
  formatRupiah,
  formatRupiahSingkat,
  formatTanggal,
  getCurrentMonthYearJakarta,
  getMonthDateRange,
} from "@/lib/format";
import {
  SavingsContribution,
  Transaction,
  TRANSACTION_TYPE_LABELS,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Download,
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";

type PeriodMode = "month" | "year";

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function ReportsClient() {
  const { hideBalances } = usePrivacy();
  const currentMY = getCurrentMonthYearJakarta();

  const [periodMode, setPeriodMode] = useState<PeriodMode>("month");
  const [month, setMonth] = useState<number>(currentMY.month);
  const [year, setYear] = useState<number>(currentMY.year);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [yearTransactions, setYearTransactions] = useState<Transaction[]>([]);
  const [contributions, setContributions] = useState<SavingsContribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const yearStart = `${year}-01-01`;
      const yearEnd = `${year}-12-31`;

      const { startDate, endDate } =
        periodMode === "month"
          ? getMonthDateRange(month, year)
          : { startDate: yearStart, endDate: yearEnd };

      const [periodTxRes, yearTxRes, contribRes] = await Promise.all([
        supabase
          .from("transactions")
          .select(
            "*, category:categories(*), wallet:wallets!transactions_wallet_id_fkey(*), destination_wallet:wallets!transactions_destination_wallet_id_fkey(*)"
          )
          .gte("transaction_date", startDate)
          .lte("transaction_date", endDate)
          .order("transaction_date", { ascending: false }),
        supabase
          .from("transactions")
          .select("id, type, amount, transaction_date")
          .gte("transaction_date", yearStart)
          .lte("transaction_date", yearEnd),
        supabase
          .from("savings_contributions")
          .select("*, goal:savings_goals(id, name), wallet:wallets(id, name)")
          .gte("contribution_date", startDate)
          .lte("contribution_date", endDate)
          .order("contribution_date", { ascending: false }),
      ]);

      if (periodTxRes.error) throw periodTxRes.error;
      if (yearTxRes.error) throw yearTxRes.error;
      if (contribRes.error) throw contribRes.error;

      setTransactions((periodTxRes.data ?? []) as Transaction[]);
      setYearTransactions((yearTxRes.data ?? []) as Transaction[]);
      setContributions((contribRes.data ?? []) as SavingsContribution[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat laporan keuangan."
      );
    } finally {
      setLoading(false);
    }
  }, [periodMode, month, year]);

  useEffect(() => {
    async function run() {
      await loadReports();
    }
    void run();
  }, [loadReports]);

  const totalIncome = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + Number(t.amount), 0),
    [transactions]
  );

  const totalExpense = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + Number(t.amount), 0),
    [transactions]
  );

  const netCashflow = totalIncome - totalExpense;

  const totalSavedNet = useMemo(
    () =>
      contributions.reduce(
        (s, c) =>
          c.type === "deposit" ? s + Number(c.amount) : s - Number(c.amount),
        0
      ),
    [contributions]
  );

  // Monthly comparison chart for the selected year
  const monthlyChartData = useMemo(() => {
    const months = BULAN_SINGKAT.map((label) => ({
      name: label,
      pemasukan: 0,
      pengeluaran: 0,
    }));

    for (const tx of yearTransactions) {
      if (tx.type === "transfer") continue;
      const m = Number(tx.transaction_date.slice(5, 7));
      if (m >= 1 && m <= 12) {
        if (tx.type === "income") {
          months[m - 1].pemasukan += Number(tx.amount);
        } else if (tx.type === "expense") {
          months[m - 1].pengeluaran += Number(tx.amount);
        }
      }
    }

    return months;
  }, [yearTransactions]);

  // Expense by category
  const expenseByCategory = useMemo(() => {
    const map = new Map<
      string,
      { name: string; color: string; total: number; count: number }
    >();

    for (const tx of transactions) {
      if (tx.type !== "expense") continue;
      const name = tx.category?.name ?? "Tanpa Kategori";
      const color = tx.category?.color ?? "#9A8A81";
      const prev = map.get(name);
      if (prev) {
        prev.total += Number(tx.amount);
        prev.count += 1;
      } else {
        map.set(name, { name, color, total: Number(tx.amount), count: 1 });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [transactions]);

  function handleExportCsv() {
    const headers = [
      "Tanggal",
      "Jenis",
      "Kategori",
      "Dompet",
      "Dompet Tujuan",
      "Nominal (IDR)",
      "Catatan",
    ];

    const rows = transactions.map((tx) => [
      tx.transaction_date,
      TRANSACTION_TYPE_LABELS[tx.type],
      tx.type === "transfer" ? "-" : tx.category?.name ?? "-",
      tx.wallet?.name ?? "-",
      tx.type === "transfer" ? tx.destination_wallet?.name ?? "-" : "-",
      String(tx.amount),
      tx.note ?? "",
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
        .join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const periodLabel =
      periodMode === "month"
        ? `${year}-${String(month).padStart(2, "0")}`
        : `${year}`;

    link.href = url;
    link.download = `sakuin-transaksi-${periodLabel}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const yearOptions = [
    currentMY.year - 1,
    currentMY.year,
    currentMY.year + 1,
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
            Evaluasi Keuangan
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
            Laporan{" "}
            {periodMode === "month"
              ? `${BULAN_INDONESIA[month - 1]} ${year}`
              : `Tahun ${year}`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={periodMode}
            onValueChange={(v) => setPeriodMode(v as PeriodMode)}
          >
            <SelectTrigger className="w-[125px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Bulanan</SelectItem>
              <SelectItem value="year">Tahunan</SelectItem>
            </SelectContent>
          </Select>

          {periodMode === "month" && (
            <Select
              value={String(month)}
              onValueChange={(v) => setMonth(Number(v))}
            >
              <SelectTrigger className="w-[135px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BULAN_INDONESIA.map((b, idx) => (
                  <SelectItem key={b} value={String(idx + 1)}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select
            value={String(year)}
            onValueChange={(v) => setYear(Number(v))}
          >
            <SelectTrigger className="w-[92px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {yearOptions.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="default"
            onClick={handleExportCsv}
            disabled={transactions.length === 0}
          >
            <Download className="h-4 w-4" />
            Ekspor CSV
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#C94A38]/40 bg-[#FBE9E7] p-4 text-sm text-[#C94A38]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <div className="h-24 rounded-xl bg-white/60 border border-[#E2D5C5] animate-pulse" />
          <div className="h-72 rounded-xl bg-white/60 border border-[#E2D5C5] animate-pulse" />
        </div>
      ) : (
        <>
          {/* Ringkasan Periode */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pb-8 border-b border-[#241A16]/15">
            <div className="lg:border-r lg:border-[#E2D5C5] lg:pr-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                Total Pemasukan
              </p>
              <p className="font-heading text-2xl sm:text-3xl font-extrabold text-[#2A7B6F] tabular-nums mt-1">
                +{formatRupiah(totalIncome, hideBalances)}
              </p>
            </div>

            <div className="lg:border-r lg:border-[#E2D5C5] lg:pr-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                Total Pengeluaran
              </p>
              <p className="font-heading text-2xl sm:text-3xl font-extrabold text-[#C94A38] tabular-nums mt-1">
                -{formatRupiah(totalExpense, hideBalances)}
              </p>
            </div>

            <div className="lg:border-r lg:border-[#E2D5C5] lg:pr-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                Selisih Arus Kas
              </p>
              <p
                className={`font-heading text-2xl sm:text-3xl font-extrabold tabular-nums mt-1 ${
                  netCashflow >= 0 ? "text-[#241A16]" : "text-[#C94A38]"
                }`}
              >
                {netCashflow >= 0 ? "+" : ""}
                {formatRupiah(netCashflow, hideBalances)}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                Alokasi Tabungan Bersih
              </p>
              <p className="font-heading text-2xl sm:text-3xl font-extrabold text-[#241A16] tabular-nums mt-1">
                {formatRupiah(totalSavedNet, hideBalances)}
              </p>
            </div>
          </section>

          {/* Perbandingan Bulanan Sepanjang Tahun */}
          <section className="rounded-xl border border-[#241A16] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="font-heading text-lg font-bold text-[#241A16]">
                  Perbandingan Pemasukan & Pengeluaran {year}
                </h2>
                <p className="text-xs text-[#6E5E56]">
                  Tren arus kas bulanan sepanjang tahun (tidak termasuk transfer
                  antardompet)
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#9ACEC8] border border-[#241A16]/20" />
                  Pemasukan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#E99B35] border border-[#241A16]/20" />
                  Pengeluaran
                </span>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyChartData}
                  margin={{ top: 4, right: 8, left: -12, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2D5C5"
                  />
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
                    formatter={(value) =>
                      formatRupiah(Number(value), hideBalances)
                    }
                    contentStyle={{
                      backgroundColor: "#FAF2E8",
                      borderColor: "#241A16",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="pemasukan"
                    name="Pemasukan"
                    fill="#9ACEC8"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="pengeluaran"
                    name="Pengeluaran"
                    fill="#E99B35"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Breakdown Kategori & Riwayat Tabungan */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-heading text-xl font-bold text-[#241A16]">
                Pengeluaran per Kategori
              </h2>

              {expenseByCategory.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E2D5C5] bg-white p-6 text-center text-sm text-[#6E5E56]">
                  Belum ada data pengeluaran pada periode ini.
                </div>
              ) : (
                <div className="rounded-xl border border-[#241A16]/20 bg-white divide-y divide-[#E2D5C5]">
                  {expenseByCategory.map((cat) => {
                    const pct =
                      totalExpense > 0
                        ? Math.round((cat.total / totalExpense) * 100)
                        : 0;
                    return (
                      <div key={cat.name} className="p-4 space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="h-3 w-3 rounded-full shrink-0"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span className="font-semibold truncate">
                              {cat.name}
                            </span>
                            <span className="text-xs text-[#6E5E56]">
                              ({cat.count}x)
                            </span>
                          </div>
                          <span className="font-heading font-bold tabular-nums shrink-0">
                            {formatRupiah(cat.total, hideBalances)} · {pct}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#FAF2E8] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: cat.color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-heading text-xl font-bold text-[#241A16]">
                Riwayat Tabungan Periode Ini
              </h2>

              {contributions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E2D5C5] bg-white p-6 text-center text-sm text-[#6E5E56]">
                  Belum ada aktivitas tabungan pada periode ini.
                </div>
              ) : (
                <div className="rounded-xl border border-[#241A16]/20 bg-white divide-y divide-[#E2D5C5]">
                  {contributions.map((c) => {
                    const isDeposit = c.type === "deposit";
                    return (
                      <div
                        key={c.id}
                        className="p-4 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`h-8 w-8 rounded-lg border border-[#241A16]/15 flex items-center justify-center shrink-0 ${
                              isDeposit
                                ? "bg-[#E1F2F0] text-[#2A7B6F]"
                                : "bg-[#FCECD4] text-[#E99B35]"
                            }`}
                          >
                            {isDeposit ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">
                              {c.goal?.name ?? "Target Tabungan"}
                            </p>
                            <p className="text-xs text-[#6E5E56] truncate">
                              {formatTanggal(c.contribution_date)}
                              {c.note ? ` · ${c.note}` : ""}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-heading font-bold text-sm tabular-nums shrink-0 ${
                            isDeposit ? "text-[#2A7B6F]" : "text-[#E99B35]"
                          }`}
                        >
                          {isDeposit ? "+" : "-"}
                          {formatRupiah(c.amount, hideBalances)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
