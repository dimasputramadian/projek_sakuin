"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { usePrivacy } from "@/components/providers/privacy-provider";
import {
  BULAN_INDONESIA,
  formatRupiah,
  formatRupiahSingkat,
  formatTanggal,
  getCurrentMonthYearJakarta,
  getMonthDateRange,
} from "@/lib/format";
import {
  Category,
  SavingsContribution,
  SavingsGoal,
  Transaction,
  TRANSACTION_TYPE_LABELS,
  Wallet,
} from "@/types/database";
import { TransactionModal } from "@/components/transaksi/transaction-modal";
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
  Plus,
  Eye,
  EyeOff,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  AlertCircle,
  ChevronRight,
} from "lucide-react";

export function DashboardClient() {
  const { hideBalances, toggleHideBalances } = usePrivacy();
  const currentMY = getCurrentMonthYearJakarta();

  const [month, setMonth] = useState<number>(currentMY.month);
  const [year, setYear] = useState<number>(currentMY.year);

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [contributions, setContributions] = useState<SavingsContribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [txModalOpen, setTxModalOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { startDate, endDate } = getMonthDateRange(month, year);

      const [walletsRes, categoriesRes, txRes, goalsRes, contribRes] =
        await Promise.all([
          supabase.from("wallets").select("*").order("created_at"),
          supabase.from("categories").select("*").order("name"),
          supabase
            .from("transactions")
            .select(
              "*, category:categories(*), wallet:wallets!transactions_wallet_id_fkey(*), destination_wallet:wallets!transactions_destination_wallet_id_fkey(*)"
            )
            .gte("transaction_date", startDate)
            .lte("transaction_date", endDate)
            .order("transaction_date", { ascending: false })
            .order("created_at", { ascending: false }),
          supabase
            .from("savings_goals")
            .select("*")
            .order("is_completed", { ascending: true })
            .order("created_at", { ascending: false }),
          supabase
            .from("savings_contributions")
            .select("*")
            .gte("contribution_date", startDate)
            .lte("contribution_date", endDate),
        ]);

      if (walletsRes.error) throw walletsRes.error;
      if (categoriesRes.error) throw categoriesRes.error;
      if (txRes.error) throw txRes.error;
      if (goalsRes.error) throw goalsRes.error;
      if (contribRes.error) throw contribRes.error;

      setWallets((walletsRes.data ?? []) as Wallet[]);
      setCategories((categoriesRes.data ?? []) as Category[]);
      setTransactions((txRes.data ?? []) as Transaction[]);
      setGoals((goalsRes.data ?? []) as SavingsGoal[]);
      setContributions((contribRes.data ?? []) as SavingsContribution[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    async function run() {
      await loadDashboard();
    }
    void run();
  }, [loadDashboard]);

  // Metrics
  const activeWallets = useMemo(
    () => wallets.filter((w) => !w.is_archived),
    [wallets]
  );

  const totalWalletBalance = useMemo(
    () => activeWallets.reduce((sum, w) => sum + Number(w.current_balance), 0),
    [activeWallets]
  );

  const totalSavingsAllocated = useMemo(
    () => goals.reduce((sum, g) => sum + Number(g.current_amount), 0),
    [goals]
  );

  const availableToSpend = totalWalletBalance - totalSavingsAllocated;

  const monthlyIncome = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + Number(t.amount), 0),
    [transactions]
  );

  const monthlyExpense = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + Number(t.amount), 0),
    [transactions]
  );

  const monthlySaved = useMemo(() => {
    return contributions.reduce((sum, c) => {
      return c.type === "deposit"
        ? sum + Number(c.amount)
        : sum - Number(c.amount);
    }, 0);
  }, [contributions]);

  // Weekly chart data for the selected month
  const weeklyChartData = useMemo(() => {
    const weeks = [
      { name: "Minggu 1", pemasukan: 0, pengeluaran: 0 },
      { name: "Minggu 2", pemasukan: 0, pengeluaran: 0 },
      { name: "Minggu 3", pemasukan: 0, pengeluaran: 0 },
      { name: "Minggu 4+", pemasukan: 0, pengeluaran: 0 },
    ];

    for (const tx of transactions) {
      if (tx.type === "transfer") continue;
      const day = Number(tx.transaction_date.slice(8, 10)) || 1;
      const idx = day <= 7 ? 0 : day <= 14 ? 1 : day <= 21 ? 2 : 3;
      if (tx.type === "income") {
        weeks[idx].pemasukan += Number(tx.amount);
      } else if (tx.type === "expense") {
        weeks[idx].pengeluaran += Number(tx.amount);
      }
    }

    return weeks;
  }, [transactions]);

  // Expense by category
  const expenseByCategory = useMemo(() => {
    const map = new Map<
      string,
      { name: string; color: string; total: number }
    >();

    for (const tx of transactions) {
      if (tx.type !== "expense") continue;
      const catName = tx.category?.name ?? "Tanpa Kategori";
      const catColor = tx.category?.color ?? "#9A8A81";
      const existing = map.get(catName);
      if (existing) {
        existing.total += Number(tx.amount);
      } else {
        map.set(catName, {
          name: catName,
          color: catColor,
          total: Number(tx.amount),
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [transactions]);

  const recentTransactions = transactions.slice(0, 6);
  const yearOptions = [
    currentMY.year - 1,
    currentMY.year,
    currentMY.year + 1,
  ];

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
            Ringkasan Keuangan
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
            {BULAN_INDONESIA[month - 1]} {year}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={String(month)}
            onValueChange={(v) => setMonth(Number(v))}
          >
            <SelectTrigger className="w-[140px]">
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

          <Select
            value={String(year)}
            onValueChange={(v) => setYear(Number(v))}
          >
            <SelectTrigger className="w-[96px]">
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
            variant="outline"
            size="icon"
            onClick={toggleHideBalances}
            title={hideBalances ? "Tampilkan nominal" : "Sembunyikan nominal"}
            aria-label={
              hideBalances ? "Tampilkan nominal" : "Sembunyikan nominal"
            }
          >
            {hideBalances ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>

          <Button
            type="button"
            variant="mint"
            onClick={() => setTxModalOpen(true)}
            disabled={activeWallets.length === 0}
          >
            <Plus className="h-4 w-4" />
            Tambah Transaksi
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#C94A38]/40 bg-[#FBE9E7] p-4 text-sm text-[#C94A38]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p>{error}</p>
            <button
              type="button"
              onClick={loadDashboard}
              className="mt-1 text-xs font-semibold underline cursor-pointer"
            >
              Muat ulang
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-24 rounded-xl bg-white/60 border border-[#E2D5C5] animate-pulse"
              />
            ))}
          </div>
          <div className="h-72 rounded-xl bg-white/60 border border-[#E2D5C5] animate-pulse" />
        </div>
      ) : (
        <>
          {/* Editorial Summary Strip (tanpa membungkus semuanya dalam card) */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 pb-8 border-b border-[#241A16]/15">
            <div className="lg:border-r lg:border-[#E2D5C5] lg:pr-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                Total Saldo Dompet
              </p>
              <p className="font-heading text-2xl sm:text-3xl font-extrabold text-[#241A16] tabular-nums mt-1.5">
                {formatRupiah(totalWalletBalance, hideBalances)}
              </p>
              <p className="text-xs text-[#6E5E56] mt-1">
                {activeWallets.length} dompet aktif
              </p>
            </div>

            <div className="lg:border-r lg:border-[#E2D5C5] lg:pr-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                Tersedia Dibelanjakan
              </p>
              <p
                className={`font-heading text-2xl sm:text-3xl font-extrabold tabular-nums mt-1.5 ${
                  availableToSpend < 0 ? "text-[#C94A38]" : "text-[#2A7B6F]"
                }`}
              >
                {formatRupiah(availableToSpend, hideBalances)}
              </p>
              <p className="text-xs text-[#6E5E56] mt-1">
                Setelah alokasi tabungan
              </p>
            </div>

            <div className="lg:border-r lg:border-[#E2D5C5] lg:pr-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                Pemasukan Bulan Ini
              </p>
              <p className="font-heading text-2xl font-bold text-[#241A16] tabular-nums mt-1.5">
                +{formatRupiah(monthlyIncome, hideBalances)}
              </p>
              <p className="text-xs text-[#2A7B6F] mt-1">
                {transactions.filter((t) => t.type === "income").length}{" "}
                transaksi masuk
              </p>
            </div>

            <div className="lg:border-r lg:border-[#E2D5C5] lg:pr-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                Pengeluaran Bulan Ini
              </p>
              <p className="font-heading text-2xl font-bold text-[#241A16] tabular-nums mt-1.5">
                -{formatRupiah(monthlyExpense, hideBalances)}
              </p>
              <p className="text-xs text-[#E99B35] font-medium mt-1">
                {monthlyIncome > 0
                  ? `${Math.round(
                      (monthlyExpense / monthlyIncome) * 100
                    )}% dari pemasukan`
                  : `${
                      transactions.filter((t) => t.type === "expense").length
                    } transaksi keluar`}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                Ditabung Bulan Ini
              </p>
              <p className="font-heading text-2xl font-bold text-[#241A16] tabular-nums mt-1.5">
                {formatRupiah(monthlySaved, hideBalances)}
              </p>
              <p className="text-xs text-[#6E5E56] mt-1">
                Alokasi bersih target tabungan
              </p>
            </div>
          </section>

          {/* Chart & Kategori Pengeluaran */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Grafik Pemasukan & Pengeluaran */}
            <div className="lg:col-span-7 rounded-xl border border-[#241A16] bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#241A16]">
                    Arus Kas Mingguan
                  </h2>
                  <p className="text-xs text-[#6E5E56]">
                    Perbandingan pemasukan & pengeluaran di{" "}
                    {BULAN_INDONESIA[month - 1]}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#9ACEC8] border border-[#241A16]/20" />
                    Masuk
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#E99B35] border border-[#241A16]/20" />
                    Keluar
                  </span>
                </div>
              </div>

              <div className="h-64 w-full">
                {monthlyIncome === 0 && monthlyExpense === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-[#6E5E56] border border-dashed border-[#E2D5C5] rounded-lg">
                    Belum ada pemasukan atau pengeluaran di bulan ini.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={weeklyChartData}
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
                )}
              </div>
            </div>

            {/* Pengeluaran Berdasarkan Kategori */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold text-[#241A16]">
                  Pengeluaran per Kategori
                </h2>
                <Link
                  href="/laporan"
                  className="text-xs font-semibold text-[#6E5E56] hover:text-[#241A16] inline-flex items-center gap-0.5"
                >
                  Detail
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {expenseByCategory.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E2D5C5] bg-white/60 p-8 text-center text-sm text-[#6E5E56]">
                  Belum ada pengeluaran di bulan ini.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {expenseByCategory.slice(0, 6).map((item) => {
                    const pct =
                      monthlyExpense > 0
                        ? Math.round((item.total / monthlyExpense) * 100)
                        : 0;
                    return (
                      <div key={item.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-[#241A16] truncate pr-2">
                            {item.name}
                          </span>
                          <span className="font-heading font-bold tabular-nums shrink-0">
                            {formatRupiah(item.total, hideBalances)}{" "}
                            <span className="text-xs font-normal text-[#6E5E56]">
                              ({pct}%)
                            </span>
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#F3E7D7] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: item.color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Progres Target Tabungan & Riwayat Transaksi Terbaru */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4 border-t border-[#241A16]/15">
            {/* Progres Target Tabungan */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold text-[#241A16]">
                  Progres Target Tabungan
                </h2>
                <Link
                  href="/tabungan"
                  className="text-xs font-semibold text-[#6E5E56] hover:text-[#241A16] inline-flex items-center gap-0.5"
                >
                  Kelola
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {goals.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E2D5C5] bg-white/60 p-6 text-center space-y-2">
                  <p className="text-sm text-[#6E5E56]">
                    Belum ada target tabungan aktif.
                  </p>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/tabungan">Buat Target</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {goals.slice(0, 3).map((goal) => {
                    const pct = Math.min(
                      100,
                      Math.round(
                        (goal.current_amount / goal.target_amount) * 100
                      )
                    );
                    return (
                      <div
                        key={goal.id}
                        className="rounded-xl border border-[#E2D5C5] bg-white p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between text-sm font-semibold">
                          <span className="truncate pr-2">{goal.name}</span>
                          <span className="tabular-nums">{pct}%</span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-[#FAF2E8] border border-[#241A16]/15 overflow-hidden">
                          <div
                            className="h-full bg-[#9ACEC8]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-[#6E5E56] tabular-nums">
                          <span>
                            {formatRupiah(goal.current_amount, hideBalances)}
                          </span>
                          <span>
                            Target{" "}
                            {formatRupiah(goal.target_amount, hideBalances)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Riwayat Transaksi Terbaru */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold text-[#241A16]">
                  Transaksi Terbaru
                </h2>
                <Link
                  href="/transaksi"
                  className="text-xs font-semibold text-[#6E5E56] hover:text-[#241A16] inline-flex items-center gap-0.5"
                >
                  Lihat semua
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {recentTransactions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E2D5C5] bg-white/60 p-6 text-center space-y-2">
                  <p className="text-sm text-[#6E5E56]">
                    Belum ada transaksi pada {BULAN_INDONESIA[month - 1]} {year}.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="mint"
                    onClick={() => setTxModalOpen(true)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Catat Sekarang
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-[#E2D5C5] border-t border-b border-[#E2D5C5]">
                  {recentTransactions.map((tx) => {
                    const isIncome = tx.type === "income";
                    const isExpense = tx.type === "expense";
                    const Icon = isIncome
                      ? ArrowDownLeft
                      : isExpense
                      ? ArrowUpRight
                      : ArrowLeftRight;

                    return (
                      <div
                        key={tx.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`h-9 w-9 rounded-lg border border-[#241A16]/15 flex items-center justify-center shrink-0 ${
                              isIncome
                                ? "bg-[#E1F2F0] text-[#2A7B6F]"
                                : isExpense
                                ? "bg-[#FCECD4] text-[#241A16]"
                                : "bg-[#F3E7D7] text-[#241A16]"
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#241A16] truncate">
                              {tx.note ||
                                (tx.type === "transfer"
                                  ? `Transfer ke ${
                                      tx.destination_wallet?.name ?? "Dompet"
                                    }`
                                  : tx.category?.name ??
                                    TRANSACTION_TYPE_LABELS[tx.type])}
                            </p>
                            <p className="text-xs text-[#6E5E56] truncate">
                              {formatTanggal(tx.transaction_date)} ·{" "}
                              {tx.type === "transfer"
                                ? `${tx.wallet?.name ?? "-"} → ${
                                    tx.destination_wallet?.name ?? "-"
                                  }`
                                : `${tx.category?.name ?? "-"} · ${
                                    tx.wallet?.name ?? "-"
                                  }`}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-heading font-bold text-sm tabular-nums shrink-0 ${
                            isIncome
                              ? "text-[#2A7B6F]"
                              : isExpense
                              ? "text-[#C94A38]"
                              : "text-[#6E5E56]"
                          }`}
                        >
                          {isIncome ? "+" : isExpense ? "-" : ""}
                          {formatRupiah(tx.amount, hideBalances)}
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

      <TransactionModal
        open={txModalOpen}
        onOpenChange={setTxModalOpen}
        wallets={wallets}
        categories={categories}
        onSuccess={loadDashboard}
      />
    </div>
  );
}
