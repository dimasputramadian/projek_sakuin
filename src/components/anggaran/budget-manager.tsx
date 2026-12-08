"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { fetchAllPages } from "@/lib/supabase/fetch-all-pages";
import { usePrivacy } from "@/components/providers/privacy-provider";
import { usePwa } from "@/components/pwa/pwa-provider";
import {
  BULAN_INDONESIA,
  formatRupiah,
  getCurrentMonthYearJakarta,
  getMonthDateRange,
} from "@/lib/format";
import {
  BUDGET_STATUS_BAR_COLORS,
  BUDGET_STATUS_LABELS,
  getBudgetBarPercent,
  getBudgetErrorMessage,
  getBudgetPercent,
  getBudgetStatus,
  sumExpensesByCategory,
} from "@/lib/budgets";
import {
  Budget,
  BudgetStatus,
  Category,
  Transaction,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  PiggyBank,
  Plus,
  Receipt,
  Trash2,
} from "lucide-react";

type ExpenseRow = Pick<
  Transaction,
  "id" | "type" | "amount" | "category_id"
>;

interface BudgetRow extends Budget {
  spent: number;
  percent: number;
  status: BudgetStatus;
}

const STATUS_RANK: Record<BudgetStatus, number> = {
  over: 0,
  full: 1,
  warning: 2,
  safe: 3,
};

const STATUS_BADGE_VARIANT: Record<
  BudgetStatus,
  "success" | "orange" | "danger"
> = {
  safe: "success",
  warning: "orange",
  full: "danger",
  over: "danger",
};

function readErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    const message = String(error.message ?? "");
    if (message) return message;
  }
  return fallback;
}

export function BudgetManager() {
  const { hideBalances } = usePrivacy();
  const { isOnline } = usePwa();
  const currentMY = getCurrentMonthYearJakarta();

  const [userId, setUserId] = useState("");
  const [month, setMonth] = useState(currentMY.month);
  const [year, setYear] = useState(currentMY.year);

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Dialog tambah/edit
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [formCategoryId, setFormCategoryId] = useState("");
  const [formLimit, setFormLimit] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Konfirmasi hapus
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Mencegah respons permintaan lama menimpa data bulan terbaru.
  const requestRef = useRef(0);

  const monthLabel = `${BULAN_INDONESIA[month - 1]} ${year}`;
  const yearOptions = [currentMY.year - 1, currentMY.year, currentMY.year + 1];

  const loadData = useCallback(async (): Promise<boolean> => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError(null);
    // Jangan biarkan data bulan sebelumnya tampil sambil memuat / saat error.
    setBudgets([]);
    setExpenses([]);
    try {
      const supabase = createClient();
      const { startDate, endDate } = getMonthDateRange(month, year);

      const [userRes, categoriesRes, budgetsData, expenses] =
        await Promise.all([
          supabase.auth.getSession(),
          supabase
            .from("categories")
            .select("*")
            .eq("type", "expense")
            .order("name"),
          fetchAllPages<Budget>((from, to) =>
            supabase
              .from("budgets")
              .select("*, category:categories(*)")
              .eq("month_start", startDate)
              .order("created_at")
              .order("id")
              .range(from, to)
          ),
          fetchAllPages<ExpenseRow>((from, to) =>
            supabase
              .from("transactions")
              .select("id, type, amount, category_id")
              .eq("type", "expense")
              .gte("transaction_date", startDate)
              .lte("transaction_date", endDate)
              .order("transaction_date", { ascending: false })
              .order("created_at", { ascending: false })
              .order("id")
              .range(from, to)
          ),
        ]);

      // Respons lama tidak boleh menimpa permintaan bulan yang sedang aktif.
      if (requestId !== requestRef.current) return false;

      if (userRes.error) throw userRes.error;
      if (!userRes.data.session?.user) {
        throw new Error("Sesi tidak ditemukan. Silakan masuk kembali.");
      }
      if (categoriesRes.error) throw categoriesRes.error;

      setUserId(userRes.data.session.user.id);
      setCategories((categoriesRes.data ?? []) as Category[]);
      setBudgets(budgetsData);
      setExpenses(expenses);
      return true;
    } catch (err) {
      if (requestId !== requestRef.current) return false;
      setError(readErrorMessage(err, "Gagal memuat data anggaran."));
      return false;
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  }, [month, year]);

  useEffect(() => {
    async function run() {
      await loadData();
    }
    void run();
  }, [loadData]);

  const spendingByCategory = useMemo(
    () => sumExpensesByCategory(expenses),
    [expenses]
  );

  const budgetRows = useMemo<BudgetRow[]>(() => {
    return budgets
      .map((budget) => {
        const spent = spendingByCategory.get(budget.category_id) ?? 0;
        return {
          ...budget,
          spent,
          percent: getBudgetPercent(spent, budget.limit_amount),
          status: getBudgetStatus(spent, budget.limit_amount),
        };
      })
      .sort((a, b) => {
        const statusDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
        if (statusDiff !== 0) return statusDiff;
        if (b.percent !== a.percent) return b.percent - a.percent;
        return (a.category?.name ?? "").localeCompare(
          b.category?.name ?? "",
          "id"
        );
      });
  }, [budgets, spendingByCategory]);

  const totalLimit = useMemo(
    () => budgetRows.reduce((sum, b) => sum + Number(b.limit_amount), 0),
    [budgetRows]
  );
  const totalSpent = useMemo(
    () => budgetRows.reduce((sum, b) => sum + b.spent, 0),
    [budgetRows]
  );
  const totalRemaining = totalLimit - totalSpent;
  const overallPercent = getBudgetPercent(totalSpent, totalLimit);
  const overallStatus = getBudgetStatus(totalSpent, totalLimit);

  const unbudgetedExpenses = useMemo(() => {
    const budgetedCategoryIds = new Set(
      budgets.map((budget) => budget.category_id)
    );
    const totals = new Map<string | null, number>();

    for (const tx of expenses) {
      if (tx.type !== "expense") continue;
      if (tx.category_id && budgetedCategoryIds.has(tx.category_id)) continue;
      const key = tx.category_id;
      totals.set(key, (totals.get(key) ?? 0) + Number(tx.amount));
    }

    return Array.from(totals, ([categoryId, total]) => {
      const category = categoryId
        ? categories.find((item) => item.id === categoryId) ?? null
        : null;

      return {
        categoryId,
        name: category?.name ?? "Tanpa Kategori",
        color: category?.color ?? "#9A8A81",
        total,
      };
    }).sort((a, b) => b.total - a.total);
  }, [budgets, categories, expenses]);

  const unbudgetedTotal = useMemo(
    () => unbudgetedExpenses.reduce((sum, item) => sum + item.total, 0),
    [unbudgetedExpenses]
  );

  const usedCategoryIds = useMemo(
    () =>
      new Set(
        budgets
          .filter((budget) => budget.id !== editingBudget?.id)
          .map((budget) => budget.category_id)
      ),
    [budgets, editingBudget]
  );

  const availableCategories = useMemo(
    () => categories.filter((category) => !usedCategoryIds.has(category.id)),
    [categories, usedCategoryIds]
  );

  const createAvailableCategories = useMemo(() => {
    const usedForCreate = new Set(
      budgets.map((budget) => budget.category_id)
    );
    return categories.filter(
      (category) => !usedForCreate.has(category.id)
    );
  }, [budgets, categories]);

  function openCreateDialog() {
    const firstAvailable = createAvailableCategories[0];
    setEditingBudget(null);
    setFormCategoryId(firstAvailable?.id ?? "");
    setFormLimit("");
    setFormError(null);
    setDialogOpen(true);
  }

  function openEditDialog(budget: Budget) {
    setEditingBudget(budget);
    setFormCategoryId(budget.category_id);
    setFormLimit(String(budget.limit_amount));
    setFormError(null);
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!isOnline || (typeof navigator !== "undefined" && !navigator.onLine)) {
      setFormError(
        "Koneksi internet terputus. Perubahan anggaran tidak dapat disimpan saat offline."
      );
      return;
    }

    if (!userId) {
      setFormError("Sesi tidak ditemukan. Silakan masuk kembali.");
      return;
    }

    if (!formCategoryId) {
      setFormError("Pilih kategori pengeluaran terlebih dahulu.");
      return;
    }

    const parsedLimit = Number(formLimit);
    if (
      !Number.isInteger(parsedLimit) ||
      !Number.isSafeInteger(parsedLimit) ||
      parsedLimit <= 0
    ) {
      setFormError(
        "Batas anggaran wajib berupa bilangan bulat lebih dari Rp0."
      );
      return;
    }

    const duplicate = budgets.some(
      (budget) =>
        budget.category_id === formCategoryId &&
        budget.id !== editingBudget?.id
    );
    if (duplicate) {
      setFormError(
        "Kategori ini sudah memiliki anggaran pada bulan tersebut."
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      if (editingBudget) {
        const { error: updateError } = await supabase
          .from("budgets")
          .update({
            category_id: formCategoryId,
            limit_amount: parsedLimit,
          })
          .eq("id", editingBudget.id);

        if (updateError) throw updateError;
      } else {
        const { startDate } = getMonthDateRange(month, year);
        const { error: insertError } = await supabase.from("budgets").insert({
          user_id: userId,
          category_id: formCategoryId,
          month_start: startDate,
          limit_amount: parsedLimit,
        });

        if (insertError) throw insertError;
      }

      setDialogOpen(false);
      const reloaded = await loadData();
      if (reloaded) {
        setSuccessMessage(
          editingBudget
            ? "Anggaran berhasil diperbarui."
            : "Anggaran berhasil ditambahkan."
        );
      }
    } catch (err) {
      setFormError(
        getBudgetErrorMessage(err, "Gagal menyimpan anggaran.")
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    if (!isOnline || (typeof navigator !== "undefined" && !navigator.onLine)) {
      setError(
        "Koneksi internet terputus. Penghapusan anggaran tidak dapat dilakukan saat offline."
      );
      setDeleteTarget(null);
      return;
    }

    setDeleting(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from("budgets")
        .delete()
        .eq("id", deleteTarget.id);

      if (deleteError) throw deleteError;

      setDeleteTarget(null);
      const reloaded = await loadData();
      if (reloaded) {
        setSuccessMessage("Anggaran berhasil dihapus.");
      }
    } catch (err) {
      setDeleteTarget(null);
      setError(getBudgetErrorMessage(err, "Gagal menghapus anggaran."));
    } finally {
      setDeleting(false);
    }
  }

  const overallBadgeVariant =
    totalLimit > 0 ? STATUS_BADGE_VARIANT[overallStatus] : "default";

  return (
    <div className="space-y-8">
      {/* Header & filter */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
            Perencanaan Pengeluaran
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
            Anggaran
          </h1>
          <p className="text-sm text-[#6E5E56] mt-2 max-w-2xl">
            Tetapkan batas pengeluaran per kategori. Penggunaan dihitung
            otomatis dari transaksi pengeluaran; pemasukan dan transfer tidak
            ikut dihitung.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={String(month)}
            onValueChange={(value) => {
              setMonth(Number(value));
              setSuccessMessage(null);
            }}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BULAN_INDONESIA.map((bulan, index) => (
                <SelectItem key={bulan} value={String(index + 1)}>
                  {bulan}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={String(year)}
            onValueChange={(value) => {
              setYear(Number(value));
              setSuccessMessage(null);
            }}
          >
            <SelectTrigger className="w-[96px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {yearOptions.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="mint"
            onClick={openCreateDialog}
            disabled={
              loading ||
              categories.length === 0 ||
              createAvailableCategories.length === 0
            }
            title={
              categories.length === 0
                ? "Buat kategori pengeluaran terlebih dahulu di Pengaturan"
                : createAvailableCategories.length === 0
                ? "Semua kategori pengeluaran sudah memiliki anggaran bulan ini"
                : undefined
            }
          >
            <Plus className="h-4 w-4" />
            Tambah Anggaran
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#C94A38]/40 bg-[#FBE9E7] p-4 text-sm text-[#C94A38]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p>{error}</p>
            <button
              type="button"
              onClick={loadData}
              className="mt-1 text-xs font-semibold underline cursor-pointer"
            >
              Muat ulang
            </button>
          </div>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#2A7B6F]/40 bg-[#E3F3F0] p-4 text-sm text-[#2A7B6F]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <p className="flex-1">{successMessage}</p>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-5">
          <div className="h-44 rounded-xl border border-[#E2D5C5] bg-white/60 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-44 rounded-xl border border-[#E2D5C5] bg-white/60 animate-pulse"
              />
            ))}
          </div>
        </div>
      ) : (
        <>
          {budgetRows.length === 0 ? (
            <section className="rounded-2xl border border-dashed border-[#241A16]/30 bg-white p-8 sm:p-10 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-xl bg-[#F3E7D7] flex items-center justify-center">
                <PiggyBank className="h-6 w-6 text-[#241A16]" />
              </div>
              <h2 className="font-heading text-xl font-bold text-[#241A16]">
                Belum ada anggaran untuk {monthLabel}
              </h2>
              <p className="text-sm text-[#6E5E56] max-w-md mx-auto">
                Tetapkan batas pengeluaran per kategori agar kamu bisa memantau
                sisa uang sebelum bulan berakhir.
              </p>
              {categories.length === 0 ? (
                <Button asChild variant="outline">
                  <Link href="/pengaturan">Buat Kategori Pengeluaran</Link>
                </Button>
              ) : (
                <Button type="button" variant="mint" onClick={openCreateDialog}>
                  <Plus className="h-4 w-4" />
                  Buat Anggaran Pertama
                </Button>
              )}
            </section>
          ) : (
            <>
              {/* Ringkasan keseluruhan */}
              <section className="rounded-xl border border-[#241A16] bg-white p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                      Ringkasan Anggaran
                    </p>
                    <h2 className="font-heading text-xl font-bold text-[#241A16] mt-0.5">
                      {monthLabel}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={overallBadgeVariant}>
                      {BUDGET_STATUS_LABELS[overallStatus]}
                    </Badge>
                    <Badge variant="default">
                      {budgetRows.length} kategori
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                      Total Anggaran
                    </p>
                    <p className="font-heading text-2xl sm:text-3xl font-extrabold text-[#241A16] tabular-nums mt-1">
                      {formatRupiah(totalLimit, hideBalances)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                      Terpakai
                    </p>
                    <p className="font-heading text-2xl sm:text-3xl font-extrabold text-[#241A16] tabular-nums mt-1">
                      {formatRupiah(totalSpent, hideBalances)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                      {totalRemaining < 0 ? "Kelebihan" : "Sisa Anggaran"}
                    </p>
                    <p
                      className={`font-heading text-2xl sm:text-3xl font-extrabold tabular-nums mt-1 ${
                        totalRemaining < 0 ? "text-[#C94A38]" : "text-[#2A7B6F]"
                      }`}
                    >
                      {formatRupiah(Math.abs(totalRemaining), hideBalances)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#6E5E56]">
                    <span>Penggunaan total anggaran</span>
                    <span className="font-semibold tabular-nums">
                      {overallPercent}%
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-[#F3E7D7] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${getBudgetBarPercent(
                          totalSpent,
                          totalLimit
                        )}%`,
                        backgroundColor: BUDGET_STATUS_BAR_COLORS[overallStatus],
                      }}
                    />
                  </div>
                </div>

                <p className="text-xs text-[#6E5E56] leading-relaxed">
                  Pengeluaran yang melebihi anggaran tetap dicatat dan tidak
                  diblokir. Status akan berubah menjadi Overbudget, bukan
                  membuat transaksi gagal.
                </p>
              </section>

              {/* Daftar anggaran per kategori */}
              <section className="space-y-4">
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#241A16]">
                    Anggaran per Kategori
                  </h2>
                  <p className="text-xs text-[#6E5E56]">
                    Status aman di bawah 80%, hampir habis 80–99%, habis tepat
                    100%, dan overbudget di atas 100%.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {budgetRows.map((budget) => {
                    const remaining = budget.limit_amount - budget.spent;
                    const categoryName =
                      budget.category?.name ?? "Kategori Pengeluaran";

                    return (
                      <article
                        key={budget.id}
                        className="rounded-xl border border-[#E2D5C5] bg-white p-5 space-y-3.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className="h-9 w-9 rounded-lg border border-[#241A16]/15 shrink-0"
                              style={{
                                backgroundColor:
                                  budget.category?.color ?? "#9ACEC8",
                              }}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <h3 className="font-heading text-base font-bold text-[#241A16] truncate">
                                {categoryName}
                              </h3>
                              <p className="text-xs text-[#6E5E56] tabular-nums">
                                Batas{" "}
                                {formatRupiah(
                                  budget.limit_amount,
                                  hideBalances
                                )}
                              </p>
                            </div>
                          </div>
                          <Badge
                            variant={STATUS_BADGE_VARIANT[budget.status]}
                          >
                            {BUDGET_STATUS_LABELS[budget.status]}
                          </Badge>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#6E5E56] tabular-nums">
                              {formatRupiah(budget.spent, hideBalances)}{" "}
                              terpakai
                            </span>
                            <span className="font-semibold tabular-nums text-[#241A16]">
                              {budget.percent}%
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-[#F3E7D7] overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${getBudgetBarPercent(
                                  budget.spent,
                                  budget.limit_amount
                                )}%`,
                                backgroundColor:
                                  BUDGET_STATUS_BAR_COLORS[budget.status],
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex items-end justify-between gap-3 pt-0.5">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5E56]">
                              {remaining < 0 ? "Kelebihan" : "Sisa"}
                            </p>
                            <p
                              className={`font-heading text-lg font-bold tabular-nums ${
                                remaining < 0
                                  ? "text-[#C94A38]"
                                  : "text-[#241A16]"
                              }`}
                            >
                              {formatRupiah(Math.abs(remaining), hideBalances)}
                            </p>
                          </div>

                          <div className="flex items-center gap-1">
                            <Tooltip
                              label={`Edit anggaran ${categoryName}`}
                            >
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Edit anggaran ${categoryName}`}
                                onClick={() => openEditDialog(budget)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </Tooltip>
                            <Tooltip
                              label={`Hapus anggaran ${categoryName}`}
                            >
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Hapus anggaran ${categoryName}`}
                                className="text-[#C94A38] hover:bg-[#FBE9E7]"
                                onClick={() => setDeleteTarget(budget)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </Tooltip>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* Pengeluaran tanpa anggaran */}
          <section className="rounded-xl border border-[#241A16]/25 bg-[#FBF6EE] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="h-9 w-9 rounded-lg bg-[#FCECD4] border border-[#241A16]/15 text-[#241A16] flex items-center justify-center shrink-0">
                  <Receipt className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#241A16]">
                    Pengeluaran Tanpa Anggaran
                  </h2>
                  <p className="text-xs text-[#6E5E56] mt-0.5">
                    Pengeluaran pada kategori yang belum memiliki anggaran
                    bulan ini.
                  </p>
                </div>
              </div>
              <p className="font-heading text-xl font-bold tabular-nums text-[#241A16] sm:text-right">
                {formatRupiah(unbudgetedTotal, hideBalances)}
              </p>
            </div>

            {unbudgetedExpenses.length === 0 ? (
              <p className="text-sm text-[#6E5E56] border border-dashed border-[#E2D5C5] rounded-lg p-4">
                {expenses.length === 0
                  ? `Belum ada transaksi pengeluaran pada ${monthLabel}.`
                  : "Semua pengeluaran bulan ini sudah tercakup dalam anggaran."}
              </p>
            ) : (
              <div className="divide-y divide-[#E2D5C5] border-t border-[#E2D5C5]">
                {unbudgetedExpenses.map((item) => (
                  <div
                    key={item.categoryId ?? "uncategorized"}
                    className="py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0 border border-[#241A16]/15"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="text-[#241A16] font-medium truncate">
                        {item.name}
                      </span>
                    </span>
                    <span className="font-heading font-bold tabular-nums shrink-0 text-[#241A16]">
                      {formatRupiah(item.total, hideBalances)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Dialog tambah/edit anggaran */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setFormError(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingBudget ? "Edit Anggaran" : "Tambah Anggaran"}
            </DialogTitle>
            <DialogDescription>
              Anggaran berlaku untuk {monthLabel}. Satu kategori hanya boleh
              memiliki satu anggaran pada bulan yang sama.
            </DialogDescription>
          </DialogHeader>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#C94A38]/40 bg-[#FBE9E7] px-3 py-2.5 text-xs text-[#C94A38]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="budget-category">Kategori Pengeluaran</Label>
              <Select
                value={formCategoryId}
                onValueChange={setFormCategoryId}
              >
                <SelectTrigger id="budget-category">
                  <SelectValue placeholder="Pilih kategori" />
                </SelectTrigger>
                <SelectContent>
                  {availableCategories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-[#6E5E56]">
                Hanya kategori pengeluaran milikmu yang dapat dipilih.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="budget-limit">Batas Anggaran (Rp)</Label>
              <Input
                id="budget-limit"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                placeholder="Contoh: 750000"
                value={formLimit}
                onChange={(event) => setFormLimit(event.target.value)}
                className="font-heading font-bold text-lg h-12"
                required
              />
              <p className="text-xs text-[#6E5E56]">
                Gunakan bilangan bulat positif. Nominal anggaran tidak mengubah
                saldo dompet.
              </p>
            </div>

            <div className="rounded-lg border border-[#E2D5C5] bg-[#F3E7D7]/60 px-3.5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5E56]">
                Bulan Anggaran
              </p>
              <p className="font-heading font-bold text-[#241A16] mt-0.5">
                {monthLabel}
              </p>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="mint"
                disabled={
                  submitting ||
                  !isOnline ||
                  availableCategories.length === 0
                }
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : !isOnline ? (
                  "Offline — Tidak Tersedia"
                ) : editingBudget ? (
                  "Simpan Perubahan"
                ) : (
                  "Simpan Anggaran"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog konfirmasi hapus */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Anggaran?</DialogTitle>
            <DialogDescription>
              Anggaran kategori{" "}
              <strong className="text-[#241A16]">
                {deleteTarget?.category?.name ?? "ini"}
              </strong>{" "}
              sebesar{" "}
              <strong className="text-[#241A16]">
                {deleteTarget
                  ? formatRupiah(deleteTarget.limit_amount, hideBalances)
                  : ""}
              </strong>{" "}
              akan dihapus dari {monthLabel}. Transaksi pengeluaran tetap
              tersimpan dan tidak berubah.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menghapus...
                </>
              ) : (
                "Ya, Hapus"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
