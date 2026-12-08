"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { usePrivacy } from "@/components/providers/privacy-provider";
import {
  BULAN_INDONESIA,
  formatRupiah,
  formatTanggal,
  getCurrentMonthYearJakarta,
  getMonthDateRange,
} from "@/lib/format";
import {
  Category,
  Transaction,
  TRANSACTION_TYPE_LABELS,
  Wallet,
} from "@/types/database";
import { TransactionModal } from "@/components/transaksi/transaction-modal";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  AlertCircle,
  Loader2,
  Receipt,
} from "lucide-react";

type SortOrder = "date_desc" | "date_asc" | "amount_desc" | "amount_asc";

export function TransactionManager() {
  const { hideBalances } = usePrivacy();
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentMY = getCurrentMonthYearJakarta();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterWallet, setFilterWallet] = useState<string>("all");
  const [filterMonth, setFilterMonth] = useState<string>(
    String(currentMY.month)
  );
  const [filterYear, setFilterYear] = useState<string>(String(currentMY.year));
  const [sortOrder, setSortOrder] = useState<SortOrder>("date_desc");

  // Modal & Delete confirm
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Open modal automatically if ?tambah=1
  useEffect(() => {
    async function run() {
      if (searchParams.get("tambah") === "1") {
        setEditingTx(null);
        setModalOpen(true);
        router.replace("/transaksi", { scroll: false });
      }
    }
    void run();
  }, [searchParams, router]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();

      const [walletsRes, categoriesRes] = await Promise.all([
        supabase.from("wallets").select("*").order("created_at"),
        supabase.from("categories").select("*").order("name"),
      ]);

      if (walletsRes.error) throw walletsRes.error;
      if (categoriesRes.error) throw categoriesRes.error;

      setWallets((walletsRes.data ?? []) as Wallet[]);
      setCategories((categoriesRes.data ?? []) as Category[]);

      let txQuery = supabase
        .from("transactions")
        .select(
          "*, category:categories(*), wallet:wallets!transactions_wallet_id_fkey(*), destination_wallet:wallets!transactions_destination_wallet_id_fkey(*)"
        )
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false });

      if (filterMonth !== "all" && filterYear !== "all") {
        const { startDate, endDate } = getMonthDateRange(
          Number(filterMonth),
          Number(filterYear)
        );
        txQuery = txQuery
          .gte("transaction_date", startDate)
          .lte("transaction_date", endDate);
      } else if (filterYear !== "all") {
        txQuery = txQuery
          .gte("transaction_date", `${filterYear}-01-01`)
          .lte("transaction_date", `${filterYear}-12-31`);
      }

      const { data: txData, error: txError } = await txQuery;
      if (txError) throw txError;

      setTransactions((txData ?? []) as Transaction[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data transaksi."
      );
    } finally {
      setLoading(false);
    }
  }, [filterMonth, filterYear]);

  useEffect(() => {
    async function run() {
      await loadData();
    }
    void run();
  }, [loadData]);

  async function handleDelete() {
    if (!deleteTarget) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError(
        "Koneksi internet terputus. Penghapusan transaksi tidak diizinkan saat offline untuk menjaga konsistensi saldo."
      );
      setDeleteTarget(null);
      return;
    }
    setDeleting(true);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc(
        "delete_transaction_atomic",
        {
          p_tx_id: deleteTarget.id,
        }
      );
      if (rpcError) throw rpcError;
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus transaksi."
      );
    } finally {
      setDeleting(false);
    }
  }

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (filterType !== "all" && tx.type !== filterType) return false;
      if (
        filterWallet !== "all" &&
        tx.wallet_id !== filterWallet &&
        tx.destination_wallet_id !== filterWallet
      ) {
        return false;
      }
      if (q) {
        const noteMatch = (tx.note ?? "").toLowerCase().includes(q);
        const catMatch = (tx.category?.name ?? "").toLowerCase().includes(q);
        const walletMatch = (tx.wallet?.name ?? "").toLowerCase().includes(q);
        const destMatch = (tx.destination_wallet?.name ?? "")
          .toLowerCase()
          .includes(q);
        if (!noteMatch && !catMatch && !walletMatch && !destMatch) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortOrder === "date_desc") {
        return (
          b.transaction_date.localeCompare(a.transaction_date) ||
          b.created_at.localeCompare(a.created_at)
        );
      }
      if (sortOrder === "date_asc") {
        return (
          a.transaction_date.localeCompare(b.transaction_date) ||
          a.created_at.localeCompare(b.created_at)
        );
      }
      if (sortOrder === "amount_desc") return b.amount - a.amount;
      return a.amount - b.amount;
    });

    return list;
  }, [transactions, filterType, filterWallet, search, sortOrder]);

  const yearOptions = [
    currentMY.year - 1,
    currentMY.year,
    currentMY.year + 1,
  ];

  const totalIncome = filteredAndSorted
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = filteredAndSorted
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + Number(t.amount), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
            Catatan Arus Kas
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
            Transaksi
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#6E5E56] mt-2">
            <span>
              Masuk:{" "}
              <strong className="text-[#2A7B6F] tabular-nums">
                {formatRupiah(totalIncome, hideBalances)}
              </strong>
            </span>
            <span>
              Keluar:{" "}
              <strong className="text-[#C94A38] tabular-nums">
                {formatRupiah(totalExpense, hideBalances)}
              </strong>
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="mint"
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
          disabled={wallets.filter((w) => !w.is_archived).length === 0}
        >
          <Plus className="h-4 w-4" />
          Tambah Transaksi
        </Button>
      </div>

      {/* Filter & Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-[#9A8A81] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Cari catatan, kategori, dompet..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger>
            <SelectValue placeholder="Jenis" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Jenis</SelectItem>
            <SelectItem value="expense">Pengeluaran</SelectItem>
            <SelectItem value="income">Pemasukan</SelectItem>
            <SelectItem value="transfer">Transfer</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterWallet} onValueChange={setFilterWallet}>
          <SelectTrigger>
            <SelectValue placeholder="Dompet" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Dompet</SelectItem>
            {wallets.map((w) => (
              <SelectItem key={w.id} value={w.id}>
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterMonth} onValueChange={setFilterMonth}>
          <SelectTrigger>
            <SelectValue placeholder="Bulan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Bulan</SelectItem>
            {BULAN_INDONESIA.map((b, idx) => (
              <SelectItem key={b} value={String(idx + 1)}>
                {b}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex gap-2">
          <Select value={filterYear} onValueChange={setFilterYear}>
            <SelectTrigger>
              <SelectValue placeholder="Tahun" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua</SelectItem>
              {yearOptions.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={sortOrder}
            onValueChange={(v) => setSortOrder(v as SortOrder)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Urutkan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date_desc">Terbaru</SelectItem>
              <SelectItem value="date_asc">Terlama</SelectItem>
              <SelectItem value="amount_desc">Terbesar</SelectItem>
              <SelectItem value="amount_asc">Terkecil</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#C94A38]/40 bg-[#FBE9E7] p-4 text-sm text-[#C94A38]">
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

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-16 rounded-xl border border-[#E2D5C5] bg-white/60 animate-pulse"
            />
          ))}
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#241A16]/30 bg-white p-10 text-center space-y-3">
          <div className="mx-auto h-12 w-12 rounded-xl bg-[#F3E7D7] flex items-center justify-center">
            <Receipt className="h-6 w-6 text-[#241A16]" />
          </div>
          <h2 className="font-heading text-lg font-bold">
            Belum ada transaksi ditemukan
          </h2>
          <p className="text-sm text-[#6E5E56] max-w-md mx-auto">
            Catat pemasukan, pengeluaran, atau transfer antardompetmu agar
            aliran uang terlihat jelas.
          </p>
          <Button
            type="button"
            variant="mint"
            onClick={() => {
              setEditingTx(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Catat Transaksi
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border border-[#241A16] bg-white divide-y divide-[#E2D5C5]">
          {filteredAndSorted.map((tx) => {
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
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF2E8]/50 transition-colors"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <span
                    className={`h-10 w-10 rounded-lg border border-[#241A16]/15 flex items-center justify-center shrink-0 ${
                      isIncome
                        ? "bg-[#E1F2F0] text-[#2A7B6F]"
                        : isExpense
                        ? "bg-[#FCECD4] text-[#241A16]"
                        : "bg-[#F3E7D7] text-[#241A16]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-sm text-[#241A16] truncate">
                        {tx.note ||
                          (tx.type === "transfer"
                            ? `Transfer ke ${tx.destination_wallet?.name ?? "Dompet"}`
                            : tx.category?.name ??
                              TRANSACTION_TYPE_LABELS[tx.type])}
                      </p>
                      <Badge
                        variant={
                          isIncome ? "mint" : isExpense ? "orange" : "default"
                        }
                      >
                        {tx.type === "transfer"
                          ? "Transfer"
                          : tx.category?.name ?? TRANSACTION_TYPE_LABELS[tx.type]}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#6E5E56]">
                      {formatTanggal(tx.transaction_date)} ·{" "}
                      {tx.type === "transfer"
                        ? `${tx.wallet?.name ?? "-"} → ${
                            tx.destination_wallet?.name ?? "-"
                          }`
                        : tx.wallet?.name ?? "-"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0">
                  <span
                    className={`font-heading font-bold text-base tabular-nums ${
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

                  <div className="flex items-center gap-1">
                    <Tooltip label="Edit transaksi">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Edit transaksi"
                        onClick={() => {
                          setEditingTx(tx);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </Tooltip>
                    <Tooltip label="Hapus transaksi">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Hapus transaksi"
                        className="text-[#C94A38] hover:bg-[#FBE9E7]"
                        onClick={() => setDeleteTarget(tx)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </Tooltip>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit */}
      <TransactionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        wallets={wallets}
        categories={categories}
        editingTransaction={editingTx}
        onSuccess={loadData}
      />

      {/* Dialog Konfirmasi Hapus */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Transaksi?</DialogTitle>
            <DialogDescription>
              Transaksi senilai{" "}
              <strong className="text-[#241A16]">
                {deleteTarget ? formatRupiah(deleteTarget.amount) : ""}
              </strong>{" "}
              akan dihapus dan saldo dompet akan dikembalikan ke posisi
              sebelumnya.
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
