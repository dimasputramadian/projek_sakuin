"use client";

import { useState, useEffect, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { usePwa } from "@/components/pwa/pwa-provider";
import { getTodayJakarta } from "@/lib/format";
import {
  Category,
  Transaction,
  TransactionType,
  Wallet,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { AlertCircle, Loader2 } from "lucide-react";

interface TransactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wallets: Wallet[];
  categories: Category[];
  editingTransaction?: Transaction | null;
  onSuccess: () => void | Promise<void>;
}

export function TransactionModal({
  open,
  onOpenChange,
  wallets,
  categories,
  editingTransaction,
  onSuccess,
}: TransactionModalProps) {
  const activeWallets = useMemo(
    () => wallets.filter((w) => !w.is_archived),
    [wallets]
  );

  const { isOnline } = usePwa();
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [walletId, setWalletId] = useState("");
  const [destinationWalletId, setDestinationWalletId] = useState("");
  const [transactionDate, setTransactionDate] = useState(getTodayJakarta());
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    async function run() {
      if (!open) return;
      setFormError(null);

      if (editingTransaction) {
        setType(editingTransaction.type);
        setAmount(String(editingTransaction.amount));
        setCategoryId(editingTransaction.category_id ?? "");
        setWalletId(editingTransaction.wallet_id);
        setDestinationWalletId(editingTransaction.destination_wallet_id ?? "");
        setTransactionDate(editingTransaction.transaction_date);
        setNote(editingTransaction.note ?? "");
      } else {
        setType("expense");
        setAmount("");
        const defaultExpCat = categories.find((c) => c.type === "expense");
        setCategoryId(defaultExpCat?.id ?? "");
        setWalletId(activeWallets[0]?.id ?? "");
        setDestinationWalletId(activeWallets[1]?.id ?? "");
        setTransactionDate(getTodayJakarta());
        setNote("");
      }
    }
    void run();
  }, [open, editingTransaction, categories, activeWallets]);

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType);
    if (nextType === "transfer") {
      setCategoryId("");
      if (!destinationWalletId || destinationWalletId === walletId) {
        const other = activeWallets.find((w) => w.id !== walletId);
        setDestinationWalletId(other?.id ?? "");
      }
    } else {
      const firstCat = categories.find((c) => c.type === nextType);
      setCategoryId(firstCat?.id ?? "");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!isOnline || (typeof navigator !== "undefined" && !navigator.onLine)) {
      setFormError(
        "Koneksi internet terputus. Transaksi tidak dapat disimpan saat offline untuk menjaga konsistensi saldo."
      );
      return;
    }

    const parsedAmount = Number(amount.replace(/[^\d]/g, ""));
    if (!parsedAmount || parsedAmount <= 0) {
      setFormError("Nominal transaksi harus lebih dari Rp0.");
      return;
    }

    if (!walletId) {
      setFormError("Pilih dompet terlebih dahulu.");
      return;
    }

    if (type !== "transfer" && !categoryId) {
      setFormError("Pilih kategori transaksi.");
      return;
    }

    if (type === "transfer") {
      if (!destinationWalletId) {
        setFormError("Pilih dompet tujuan transfer.");
        return;
      }
      if (destinationWalletId === walletId) {
        setFormError("Dompet asal dan dompet tujuan tidak boleh sama.");
        return;
      }
    }

    if (!transactionDate) {
      setFormError("Tanggal transaksi wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      if (editingTransaction) {
        const { error: rpcError } = await supabase.rpc(
          "update_transaction_atomic",
          {
            p_tx_id: editingTransaction.id,
            p_type: type,
            p_amount: parsedAmount,
            p_category_id: type === "transfer" ? null : categoryId,
            p_wallet_id: walletId,
            p_destination_wallet_id:
              type === "transfer" ? destinationWalletId : null,
            p_transaction_date: transactionDate,
            p_note: note.trim() || null,
          }
        );
        if (rpcError) throw rpcError;
      } else {
        const { error: rpcError } = await supabase.rpc(
          "create_transaction_atomic",
          {
            p_type: type,
            p_amount: parsedAmount,
            p_category_id: type === "transfer" ? null : categoryId,
            p_wallet_id: walletId,
            p_destination_wallet_id:
              type === "transfer" ? destinationWalletId : null,
            p_transaction_date: transactionDate,
            p_note: note.trim() || null,
          }
        );
        if (rpcError) throw rpcError;
      }

      onOpenChange(false);
      await onSuccess();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan transaksi. Periksa kembali isianmu."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editingTransaction ? "Edit Transaksi" : "Catat Transaksi"}
          </DialogTitle>
          <DialogDescription>
            {type === "transfer"
              ? "Transfer antardompet tidak dihitung sebagai pemasukan maupun pengeluaran."
              : "Saldo dompet dan ringkasan keuangan akan otomatis diperbarui."}
          </DialogDescription>
        </DialogHeader>

        {formError && (
          <div className="flex items-start gap-2 rounded-lg border border-[#C94A38]/40 bg-[#FBE9E7] px-3 py-2.5 text-xs text-[#C94A38]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Jenis Transaksi */}
          <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-[#241A16]/20 bg-[#F3E7D7] p-1">
            {(
              [
                { value: "expense", label: "Pengeluaran" },
                { value: "income", label: "Pemasukan" },
                { value: "transfer", label: "Transfer" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleTypeChange(opt.value)}
                className={`py-2 px-2 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  type === opt.value
                    ? "bg-[#241A16] text-[#FAF2E8]"
                    : "text-[#6E5E56] hover:text-[#241A16]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Nominal */}
          <div className="space-y-1.5">
            <Label htmlFor="tx-amount">Nominal (Rp)</Label>
            <Input
              id="tx-amount"
              type="number"
              min={1}
              step="any"
              placeholder="Contoh: 25000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="font-heading font-bold text-lg h-12"
              required
            />
          </div>

          {/* Dompet */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="tx-wallet">
                {type === "transfer" ? "Dari Dompet" : "Dompet"}
              </Label>
              <Select value={walletId} onValueChange={setWalletId}>
                <SelectTrigger id="tx-wallet">
                  <SelectValue placeholder="Pilih dompet" />
                </SelectTrigger>
                <SelectContent>
                  {activeWallets.map((w) => (
                    <SelectItem key={w.id} value={w.id}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {type === "transfer" ? (
              <div className="space-y-1.5">
                <Label htmlFor="tx-dest-wallet">Ke Dompet</Label>
                <Select
                  value={destinationWalletId}
                  onValueChange={setDestinationWalletId}
                >
                  <SelectTrigger id="tx-dest-wallet">
                    <SelectValue placeholder="Pilih dompet tujuan" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeWallets
                      .filter((w) => w.id !== walletId)
                      .map((w) => (
                        <SelectItem key={w.id} value={w.id}>
                          {w.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="tx-category">Kategori</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger id="tx-category">
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Tanggal */}
          <div className="space-y-1.5">
            <Label htmlFor="tx-date">Tanggal</Label>
            <Input
              id="tx-date"
              type="date"
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              required
            />
          </div>

          {/* Catatan */}
          <div className="space-y-1.5">
            <Label htmlFor="tx-note">Catatan (Opsional)</Label>
            <Textarea
              id="tx-note"
              placeholder="Misal: Makan siang di kantin, bayar kos, dll."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="mint" disabled={submitting || !isOnline}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : !isOnline ? (
                "Offline — Tidak Tersedia"
              ) : editingTransaction ? (
                "Simpan Perubahan"
              ) : (
                "Simpan Transaksi"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
