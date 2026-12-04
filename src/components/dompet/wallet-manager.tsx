"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { usePrivacy } from "@/components/providers/privacy-provider";
import { formatRupiah } from "@/lib/format";
import {
  Wallet,
  WalletType,
  WALLET_TYPE_LABELS,
} from "@/types/database";
import { Button } from "@/components/ui/button";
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
  Plus,
  Pencil,
  Archive,
  ArchiveRestore,
  Banknote,
  Landmark,
  Smartphone,
  PiggyBank,
  AlertCircle,
  Loader2,
  Wallet as WalletIcon,
} from "lucide-react";

const WALLET_COLORS = [
  { value: "#9ACEC8", label: "Mint" },
  { value: "#E99B35", label: "Oranye" },
  { value: "#241A16", label: "Tinta Gelap" },
  { value: "#5B9A94", label: "Teal" },
  { value: "#D97B48", label: "Terakota" },
];

function getWalletIcon(type: WalletType) {
  switch (type) {
    case "cash":
      return Banknote;
    case "bank":
      return Landmark;
    case "ewallet":
      return Smartphone;
    case "savings":
      return PiggyBank;
  }
}

export function WalletManager() {
  const { hideBalances } = usePrivacy();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<WalletType>("cash");
  const [initialBalance, setInitialBalance] = useState("");
  const [color, setColor] = useState("#9ACEC8");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Archive confirm dialog
  const [archiveTarget, setArchiveTarget] = useState<Wallet | null>(null);
  const [archiving, setArchiving] = useState(false);

  const loadWallets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: fetchError } = await supabase
        .from("wallets")
        .select("*")
        .order("is_archived", { ascending: true })
        .order("created_at", { ascending: true });

      if (fetchError) throw fetchError;
      setWallets((data ?? []) as Wallet[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat daftar dompet."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function run() {
      await loadWallets();
    }
    void run();
  }, [loadWallets]);

  function openCreateDialog() {
    setEditingWallet(null);
    setName("");
    setType("cash");
    setInitialBalance("0");
    setColor("#9ACEC8");
    setFormError(null);
    setDialogOpen(true);
  }

  function openEditDialog(wallet: Wallet) {
    setEditingWallet(wallet);
    setName(wallet.name);
    setType(wallet.type);
    setInitialBalance(String(wallet.initial_balance));
    setColor(wallet.color || "#9ACEC8");
    setFormError(null);
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setFormError(
        "Koneksi internet terputus. Perubahan dompet tidak diizinkan saat offline untuk menjaga konsistensi saldo."
      );
      return;
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Nama dompet wajib diisi.");
      return;
    }

    const parsedInitial = Number(initialBalance.replace(/[^\d]/g, "") || "0");
    if (Number.isNaN(parsedInitial) || parsedInitial < 0) {
      setFormError("Saldo awal tidak boleh negatif.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      // `getSession` lokal (tanpa request jaringan); RLS tetap memverifikasi
      // identitas di server. Keamanan tidak dikurangi.
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) throw new Error("Sesi berakhir. Silakan masuk kembali.");

      if (editingWallet) {
        const diff = parsedInitial - editingWallet.initial_balance;
        const newCurrent = editingWallet.current_balance + diff;

        const { error: updateError } = await supabase
          .from("wallets")
          .update({
            name: trimmedName,
            type,
            initial_balance: parsedInitial,
            current_balance: newCurrent,
            color,
          })
          .eq("id", editingWallet.id)
          .eq("user_id", user.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from("wallets").insert({
          user_id: user.id,
          name: trimmedName,
          type,
          initial_balance: parsedInitial,
          current_balance: parsedInitial,
          color,
        });

        if (insertError) throw insertError;
      }

      setDialogOpen(false);
      await loadWallets();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menyimpan dompet."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleArchive() {
    if (!archiveTarget) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError(
        "Koneksi internet terputus. Perubahan status dompet tidak diizinkan saat offline."
      );
      setArchiveTarget(null);
      return;
    }
    setArchiving(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("wallets")
        .update({ is_archived: !archiveTarget.is_archived })
        .eq("id", archiveTarget.id);

      if (updateError) throw updateError;
      setArchiveTarget(null);
      await loadWallets();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengubah status arsip dompet."
      );
    } finally {
      setArchiving(false);
    }
  }

  const activeWallets = wallets.filter((w) => !w.is_archived);
  const archivedWallets = wallets.filter((w) => w.is_archived);
  const displayedWallets = showArchived ? wallets : activeWallets;
  const totalActiveBalance = activeWallets.reduce(
    (sum, w) => sum + Number(w.current_balance),
    0
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
            Manajemen Dompet
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
            Dompet & Rekening
          </h1>
          <p className="text-sm text-[#6E5E56] mt-1">
            Total saldo dompet aktif:{" "}
            <strong className="font-heading text-[#241A16] tabular-nums">
              {formatRupiah(totalActiveBalance, hideBalances)}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {archivedWallets.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowArchived((prev) => !prev)}
            >
              {showArchived
                ? "Sembunyikan Arsip"
                : `Lihat Arsip (${archivedWallets.length})`}
            </Button>
          )}
          <Button type="button" variant="mint" onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            Tambah Dompet
          </Button>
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
              onClick={loadWallets}
              className="mt-1 text-xs font-semibold underline cursor-pointer"
            >
              Muat ulang
            </button>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-40 rounded-xl border border-[#E2D5C5] bg-white/60 animate-pulse p-5"
            />
          ))}
        </div>
      ) : displayedWallets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#241A16]/30 bg-white p-10 text-center space-y-3">
          <div className="mx-auto h-12 w-12 rounded-xl bg-[#F3E7D7] flex items-center justify-center">
            <WalletIcon className="h-6 w-6 text-[#241A16]" />
          </div>
          <h2 className="font-heading text-lg font-bold">
            Belum ada dompet aktif
          </h2>
          <p className="text-sm text-[#6E5E56] max-w-md mx-auto">
            Tambahkan dompet tunai, rekening bank, atau e-wallet agar kamu bisa
            mulai mencatat transaksi.
          </p>
          <Button type="button" variant="mint" onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            Tambah Dompet Pertama
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedWallets.map((wallet) => {
            const Icon = getWalletIcon(wallet.type);
            return (
              <div
                key={wallet.id}
                className={`rounded-xl border bg-white p-5 flex flex-col justify-between transition-colors ${
                  wallet.is_archived
                    ? "border-[#E2D5C5] opacity-70"
                    : "border-[#241A16]"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="h-10 w-10 rounded-lg border border-[#241A16]/20 flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: wallet.color || "#9ACEC8",
                          color:
                            wallet.color === "#241A16" ? "#FAF2E8" : "#241A16",
                        }}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-heading font-bold text-base text-[#241A16] truncate">
                          {wallet.name}
                        </h3>
                        <p className="text-xs text-[#6E5E56]">
                          {WALLET_TYPE_LABELS[wallet.type]}
                        </p>
                      </div>
                    </div>

                    {wallet.is_archived && (
                      <Badge variant="default">Diarsipkan</Badge>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#E2D5C5]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                      Saldo Terkini
                    </p>
                    <p
                      className={`font-heading text-2xl font-extrabold tabular-nums mt-0.5 ${
                        wallet.current_balance < 0
                          ? "text-[#C94A38]"
                          : "text-[#241A16]"
                      }`}
                    >
                      {formatRupiah(wallet.current_balance, hideBalances)}
                    </p>
                    <p className="text-xs text-[#6E5E56] mt-1 tabular-nums">
                      Saldo awal:{" "}
                      {formatRupiah(wallet.initial_balance, hideBalances)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2D5C5] flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditDialog(wallet)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setArchiveTarget(wallet)}
                  >
                    {wallet.is_archived ? (
                      <>
                        <ArchiveRestore className="h-3.5 w-3.5" />
                        Aktifkan
                      </>
                    ) : (
                      <>
                        <Archive className="h-3.5 w-3.5" />
                        Arsipkan
                      </>
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dialog Tambah / Edit Dompet */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingWallet ? "Edit Dompet" : "Tambah Dompet Baru"}
            </DialogTitle>
            <DialogDescription>
              {editingWallet
                ? "Perubahan saldo awal akan menyesuaikan saldo terkini secara otomatis."
                : "Pisahkan uangmu berdasarkan tempat penyimpanan agar lebih mudah dipantau."}
            </DialogDescription>
          </DialogHeader>

          {formError && (
            <div className="flex items-start gap-2 rounded-lg border border-[#C94A38]/40 bg-[#FBE9E7] px-3 py-2.5 text-xs text-[#C94A38]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="wallet-name">Nama Dompet</Label>
              <Input
                id="wallet-name"
                placeholder="Contoh: BCA Utama, GoPay, Dompet Saku"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={60}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wallet-type">Jenis Dompet</Label>
              <Select
                value={type}
                onValueChange={(v) => setType(v as WalletType)}
              >
                <SelectTrigger id="wallet-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Uang Tunai</SelectItem>
                  <SelectItem value="bank">Rekening Bank</SelectItem>
                  <SelectItem value="ewallet">E-Wallet</SelectItem>
                  <SelectItem value="savings">Tabungan</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wallet-initial">Saldo Awal (Rp)</Label>
              <Input
                id="wallet-initial"
                type="number"
                min={0}
                step={1000}
                placeholder="0"
                value={initialBalance}
                onChange={(e) => setInitialBalance(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Warna Penanda</Label>
              <div className="flex items-center gap-2.5">
                {WALLET_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    title={c.label}
                    onClick={() => setColor(c.value)}
                    className={`h-8 w-8 rounded-full border-2 cursor-pointer transition-transform ${
                      color === c.value
                        ? "border-[#241A16] scale-110"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: c.value }}
                    aria-label={c.label}
                  />
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : editingWallet ? (
                  "Simpan Perubahan"
                ) : (
                  "Tambah Dompet"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Arsip */}
      <Dialog
        open={Boolean(archiveTarget)}
        onOpenChange={(open) => !open && setArchiveTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {archiveTarget?.is_archived
                ? "Aktifkan Kembali Dompet?"
                : "Arsipkan Dompet?"}
            </DialogTitle>
            <DialogDescription>
              {archiveTarget?.is_archived
                ? `Dompet "${archiveTarget?.name}" akan muncul kembali di pilihan transaksi dan perhitungan saldo aktif.`
                : `Dompet "${archiveTarget?.name}" akan disembunyikan dari daftar aktif tanpa menghapus riwayat transaksi sebelumnya.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setArchiveTarget(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant={archiveTarget?.is_archived ? "mint" : "default"}
              onClick={handleToggleArchive}
              disabled={archiving}
            >
              {archiving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memproses...
                </>
              ) : archiveTarget?.is_archived ? (
                "Aktifkan"
              ) : (
                "Ya, Arsipkan"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
