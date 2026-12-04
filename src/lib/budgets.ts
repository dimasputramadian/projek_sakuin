import type { BudgetStatus, Transaction } from "@/types/database";

export const BUDGET_STATUS_LABELS: Record<BudgetStatus, string> = {
  safe: "Aman",
  warning: "Hampir Habis",
  full: "Habis",
  over: "Overbudget",
};

export const BUDGET_STATUS_BAR_COLORS: Record<BudgetStatus, string> = {
  safe: "#9ACEC8",
  warning: "#E99B35",
  full: "#C94A38",
  over: "#C94A38",
};

/**
 * Status anggaran memakai nilai aktual, bukan persentase yang sudah dibulatkan,
 * agar anggaran yang belum benar-benar habis tidak dilaporkan sebagai "Habis".
 */
export function getBudgetStatus(spent: number, limit: number): BudgetStatus {
  if (limit <= 0) return "over";
  if (spent > limit) return "over";
  if (spent === limit) return "full";
  if (spent / limit >= 0.8) return "warning";
  return "safe";
}

/**
 * Persentase tampilan: dibulatkan ke bawah sebelum mencapai limit agar status
 * "Hampir Habis" tidak tampil sebagai 100%. Nilai di atas 100% tetap ditampilkan
 * apa adanya.
 */
export function getBudgetPercent(spent: number, limit: number): number {
  if (limit <= 0) return 0;
  const raw = (spent / limit) * 100;
  return spent >= limit ? Math.round(raw) : Math.floor(raw);
}

export function getBudgetBarPercent(spent: number, limit: number): number {
  return Math.min(100, Math.max(0, getBudgetPercent(spent, limit)));
}

/**
 * Menjumlahkan pengeluaran per kategori. Hanya transaksi bertipe expense yang
 * dihitung; pemasukan dan transfer tidak pernah masuk perhitungan anggaran.
 */
export function sumExpensesByCategory(
  transactions: Array<
    Pick<Transaction, "type" | "amount" | "category_id">
  >
): Map<string | null, number> {
  const totals = new Map<string | null, number>();

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const key = tx.category_id;
    totals.set(key, (totals.get(key) ?? 0) + Number(tx.amount));
  }

  return totals;
}

/**
 * Pesan error yang ramah untuk pelanggaran unique constraint, validasi kategori,
 * dan RLS. Detail teknis database tidak ditampilkan mentah-mentah ke pengguna.
 */
export function getBudgetErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (error && typeof error === "object") {
    const code = "code" in error ? String(error.code ?? "") : "";
    const message =
      "message" in error ? String(error.message ?? "") : String(error);

    if (
      code === "23505" ||
      message.includes("uq_budgets_user_category_month") ||
      message.toLowerCase().includes("duplicate key")
    ) {
      return "Kategori ini sudah memiliki anggaran pada bulan tersebut.";
    }

    if (
      message.includes("Kategori anggaran") ||
      message.includes("validate_budget_category")
    ) {
      return "Pilih kategori pengeluaran milikmu yang valid.";
    }

    if (code === "23514") {
      return "Nominal anggaran tidak valid. Gunakan bilangan bulat lebih dari Rp0.";
    }

    if (code === "42501" || message.toLowerCase().includes("row-level")) {
      return "Kamu tidak memiliki akses untuk mengubah anggaran ini.";
    }

    if (message) return message;
  }

  return fallback;
}
