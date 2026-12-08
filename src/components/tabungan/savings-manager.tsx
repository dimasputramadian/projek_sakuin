"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { usePrivacy } from "@/components/providers/privacy-provider";
import {
  formatRupiah,
  formatTanggal,
  getTodayJakarta,
} from "@/lib/format";
import {
  SavingsContribution,
  SavingsGoal,
  Wallet,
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
  Plus,
  Target,
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Trash2,
  Calendar,
  AlertCircle,
  Loader2,
  Info,
} from "lucide-react";

export function SavingsManager() {
  const { hideBalances } = usePrivacy();

  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [contributions, setContributions] = useState<SavingsContribution[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create/Edit Goal Dialog
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [goalSubmitting, setGoalSubmitting] = useState(false);
  const [goalFormError, setGoalFormError] = useState<string | null>(null);

  // Deposit/Withdraw Dialog
  const [contribDialogOpen, setContribDialogOpen] = useState(false);
  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [contribType, setContribType] = useState<"deposit" | "withdraw">(
    "deposit"
  );
  const [contribAmount, setContribAmount] = useState("");
  const [contribWalletId, setContribWalletId] = useState<string>("none");
  const [contribDate, setContribDate] = useState(getTodayJakarta());
  const [contribNote, setContribNote] = useState("");
  const [contribSubmitting, setContribSubmitting] = useState(false);
  const [contribError, setContribError] = useState<string | null>(null);

  // Delete Goal Confirm
  const [deleteGoalTarget, setDeleteGoalTarget] = useState<SavingsGoal | null>(
    null
  );
  const [deletingGoal, setDeletingGoal] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const [goalsRes, contribRes, walletsRes] = await Promise.all([
        supabase
          .from("savings_goals")
          .select("*")
          .order("is_completed", { ascending: true })
          .order("created_at", { ascending: false }),
        supabase
          .from("savings_contributions")
          .select("*, goal:savings_goals(id, name), wallet:wallets(id, name)")
          .order("contribution_date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(30),
        supabase
          .from("wallets")
          .select("*")
          .eq("is_archived", false)
          .order("created_at"),
      ]);

      if (goalsRes.error) throw goalsRes.error;
      if (contribRes.error) throw contribRes.error;
      if (walletsRes.error) throw walletsRes.error;

      setGoals((goalsRes.data ?? []) as SavingsGoal[]);
      setContributions((contribRes.data ?? []) as SavingsContribution[]);
      setWallets((walletsRes.data ?? []) as Wallet[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data tabungan."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function run() {
      await loadData();
    }
    void run();
  }, [loadData]);

  function openCreateGoal() {
    setEditingGoal(null);
    setGoalName("");
    setTargetAmount("");
    setDeadline("");
    setGoalFormError(null);
    setGoalDialogOpen(true);
  }

  function openEditGoal(goal: SavingsGoal) {
    setEditingGoal(goal);
    setGoalName(goal.name);
    setTargetAmount(String(goal.target_amount));
    setDeadline(goal.deadline ?? "");
    setGoalFormError(null);
    setGoalDialogOpen(true);
  }

  async function handleSaveGoal(e: React.FormEvent) {
    e.preventDefault();
    setGoalFormError(null);

    const trimmed = goalName.trim();
    const parsedTarget = Number(targetAmount.replace(/[^\d]/g, ""));

    if (!trimmed) {
      setGoalFormError("Nama target tabungan wajib diisi.");
      return;
    }
    if (!parsedTarget || parsedTarget <= 0) {
      setGoalFormError("Nominal target harus lebih dari Rp0.");
      return;
    }

    setGoalSubmitting(true);
    try {
      const supabase = createClient();
      // `getSession` lokal (tanpa request jaringan); RLS tetap memverifikasi
      // identitas di server. Keamanan tidak dikurangi.
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) throw new Error("Sesi berakhir. Silakan masuk kembali.");

      if (editingGoal) {
        const { error: updateError } = await supabase
          .from("savings_goals")
          .update({
            name: trimmed,
            target_amount: parsedTarget,
            deadline: deadline || null,
            is_completed: editingGoal.current_amount >= parsedTarget,
          })
          .eq("id", editingGoal.id)
          .eq("user_id", user.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("savings_goals")
          .insert({
            user_id: user.id,
            name: trimmed,
            target_amount: parsedTarget,
            deadline: deadline || null,
          });

        if (insertError) throw insertError;
      }

      setGoalDialogOpen(false);
      await loadData();
    } catch (err) {
      setGoalFormError(
        err instanceof Error ? err.message : "Gagal menyimpan target tabungan."
      );
    } finally {
      setGoalSubmitting(false);
    }
  }

  function openContribDialog(goal: SavingsGoal, type: "deposit" | "withdraw") {
    setContribGoal(goal);
    setContribType(type);
    setContribAmount("");
    setContribWalletId("none");
    setContribDate(getTodayJakarta());
    setContribNote("");
    setContribError(null);
    setContribDialogOpen(true);
  }

  async function handleSaveContribution(e: React.FormEvent) {
    e.preventDefault();
    if (!contribGoal) return;
    setContribError(null);

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setContribError(
        "Koneksi internet terputus. Alokasi atau penarikan tabungan tidak diizinkan saat offline untuk menjaga konsistensi saldo."
      );
      return;
    }

    const parsedAmount = Number(contribAmount.replace(/[^\d]/g, ""));
    if (!parsedAmount || parsedAmount <= 0) {
      setContribError("Nominal harus lebih dari Rp0.");
      return;
    }

    if (
      contribType === "withdraw" &&
      parsedAmount > contribGoal.current_amount
    ) {
      setContribError(
        `Saldo terkumpul hanya ${formatRupiah(contribGoal.current_amount)}.`
      );
      return;
    }

    setContribSubmitting(true);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc(
        "contribute_savings_atomic",
        {
          p_goal_id: contribGoal.id,
          p_type: contribType,
          p_amount: parsedAmount,
          p_wallet_id: contribWalletId === "none" ? null : contribWalletId,
          p_contribution_date: contribDate,
          p_note: contribNote.trim() || null,
        }
      );

      if (rpcError) throw rpcError;

      setContribDialogOpen(false);
      await loadData();
    } catch (err) {
      setContribError(
        err instanceof Error ? err.message : "Gagal memproses dana tabungan."
      );
    } finally {
      setContribSubmitting(false);
    }
  }

  async function handleDeleteGoal() {
    if (!deleteGoalTarget) return;
    setDeletingGoal(true);
    try {
      const supabase = createClient();
      const { error: delError } = await supabase
        .from("savings_goals")
        .delete()
        .eq("id", deleteGoalTarget.id);

      if (delError) throw delError;
      setDeleteGoalTarget(null);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus target tabungan."
      );
    } finally {
      setDeletingGoal(false);
    }
  }

  const totalAllocated = goals.reduce(
    (sum, g) => sum + Number(g.current_amount),
    0
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
            Alokasi Dana
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
            Target Tabungan
          </h1>
          <p className="text-sm text-[#6E5E56] mt-1">
            Total dana dialokasikan:{" "}
            <strong className="font-heading text-[#241A16] tabular-nums">
              {formatRupiah(totalAllocated, hideBalances)}
            </strong>
          </p>
        </div>

        <Button type="button" variant="mint" onClick={openCreateGoal}>
          <Plus className="h-4 w-4" />
          Buat Target Baru
        </Button>
      </div>

      {/* Info Anti Double Counting */}
      <div className="flex items-start gap-3 rounded-xl border border-[#241A16]/15 bg-[#E1F2F0]/60 px-4 py-3 text-xs sm:text-sm text-[#241A16]">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#2A7B6F]" />
        <p>
          Dana yang dialokasikan ke target tabungan menandai sebagian saldo
          dompetmu agar tidak terpakai belanja. Ini{" "}
          <strong>tidak dihitung sebagai pengeluaran atau aset baru</strong>,
          sehingga total kekayaanmu tetap akurat.
        </p>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#C94A38]/40 bg-[#FBE9E7] p-4 text-sm text-[#C94A38]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Goals List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-48 rounded-xl border border-[#E2D5C5] bg-white/60 animate-pulse"
            />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#241A16]/30 bg-white p-10 text-center space-y-3">
          <div className="mx-auto h-12 w-12 rounded-xl bg-[#FCECD4] flex items-center justify-center">
            <Target className="h-6 w-6 text-[#241A16]" />
          </div>
          <h2 className="font-heading text-lg font-bold">
            Belum ada target tabungan
          </h2>
          <p className="text-sm text-[#6E5E56] max-w-md mx-auto">
            Mulai dari hal kecil seperti dana darurat kos, tiket pulang
            kampung, atau beli laptop baru.
          </p>
          <Button type="button" variant="mint" onClick={openCreateGoal}>
            <Plus className="h-4 w-4" />
            Buat Target Pertama
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {goals.map((goal) => {
            const pct = Math.min(
              100,
              Math.round((goal.current_amount / goal.target_amount) * 100)
            );
            const remaining = Math.max(
              0,
              goal.target_amount - goal.current_amount
            );

            return (
              <div
                key={goal.id}
                className="rounded-xl border border-[#241A16] bg-white p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-heading text-lg font-bold text-[#241A16]">
                          {goal.name}
                        </h3>
                        {goal.is_completed && (
                          <Badge variant="mint">Tercapai</Badge>
                        )}
                      </div>
                      {goal.deadline && (
                        <p className="inline-flex items-center gap-1.5 text-xs text-[#6E5E56] mt-1">
                          <Calendar className="h-3.5 w-3.5" />
                          Target: {formatTanggal(goal.deadline)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Tooltip label="Edit target">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Edit target"
                          onClick={() => openEditGoal(goal)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </Tooltip>
                      <Tooltip label="Hapus target">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Hapus target"
                          className="text-[#C94A38] hover:bg-[#FBE9E7]"
                          onClick={() => setDeleteGoalTarget(goal)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </Tooltip>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4 space-y-2">
                    <div className="flex items-baseline justify-between">
                      <span className="font-heading text-xl font-extrabold text-[#241A16] tabular-nums">
                        {formatRupiah(goal.current_amount, hideBalances)}
                      </span>
                      <span className="text-xs font-bold text-[#241A16] tabular-nums">
                        {pct}%
                      </span>
                    </div>

                    <div className="h-3 w-full rounded-full bg-[#FAF2E8] border border-[#241A16]/20 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          goal.is_completed ? "bg-[#2A7B6F]" : "bg-[#9ACEC8]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#6E5E56] tabular-nums">
                      <span>
                        Target: {formatRupiah(goal.target_amount, hideBalances)}
                      </span>
                      {remaining > 0 && (
                        <span>
                          Kurang {formatRupiah(remaining, hideBalances)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E2D5C5] flex items-center gap-2">
                  <Button
                    type="button"
                    variant="mint"
                    size="sm"
                    className="flex-1"
                    onClick={() => openContribDialog(goal, "deposit")}
                  >
                    <ArrowDownLeft className="h-3.5 w-3.5" />
                    Tambah Dana
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    disabled={goal.current_amount <= 0}
                    onClick={() => openContribDialog(goal, "withdraw")}
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    Tarik Dana
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Riwayat Menabung */}
      <section className="space-y-3 pt-4 border-t border-[#241A16]/15">
        <h2 className="font-heading text-xl font-bold text-[#241A16]">
          Riwayat Menabung
        </h2>

        {contributions.length === 0 ? (
          <p className="text-sm text-[#6E5E56] py-4">
            Belum ada aktivitas setoran atau penarikan dana tabungan.
          </p>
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
                      className={`h-9 w-9 rounded-lg border border-[#241A16]/15 flex items-center justify-center shrink-0 ${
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
                      <p className="text-sm font-semibold text-[#241A16] truncate">
                        {isDeposit ? "Alokasi ke " : "Tarik dari "}
                        {c.goal?.name ?? "Target"}
                      </p>
                      <p className="text-xs text-[#6E5E56] truncate">
                        {formatTanggal(c.contribution_date)}
                        {c.wallet?.name ? ` · ${c.wallet.name}` : ""}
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
      </section>

      {/* Dialog Buat/Edit Target */}
      <Dialog open={goalDialogOpen} onOpenChange={setGoalDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingGoal ? "Edit Target Tabungan" : "Buat Target Tabungan"}
            </DialogTitle>
            <DialogDescription>
              Tentukan tujuan dan nominal target yang ingin kamu capai.
            </DialogDescription>
          </DialogHeader>

          {goalFormError && (
            <div className="flex items-start gap-2 rounded-lg border border-[#C94A38]/40 bg-[#FBE9E7] px-3 py-2.5 text-xs text-[#C94A38]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{goalFormError}</span>
            </div>
          )}

          <form onSubmit={handleSaveGoal} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="goal-name">Nama Target</Label>
              <Input
                id="goal-name"
                placeholder="Contoh: Dana Darurat, Beli Laptop"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                required
                maxLength={80}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-target">Nominal Target (Rp)</Label>
              <Input
                id="goal-target"
                type="number"
                min={1}
                placeholder="Contoh: 3000000"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-deadline">Deadline (Opsional)</Label>
              <Input
                id="goal-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setGoalDialogOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={goalSubmitting}>
                {goalSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan Target"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Tambah / Tarik Dana */}
      <Dialog open={contribDialogOpen} onOpenChange={setContribDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {contribType === "deposit"
                ? `Tambah Dana: ${contribGoal?.name}`
                : `Tarik Dana: ${contribGoal?.name}`}
            </DialogTitle>
            <DialogDescription>
              {contribType === "deposit"
                ? "Tandai sebagian dana di dompetmu untuk target tabungan ini."
                : `Dana tersedia di target ini: ${
                    contribGoal ? formatRupiah(contribGoal.current_amount) : ""
                  }`}
            </DialogDescription>
          </DialogHeader>

          {contribError && (
            <div className="flex items-start gap-2 rounded-lg border border-[#C94A38]/40 bg-[#FBE9E7] px-3 py-2.5 text-xs text-[#C94A38]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{contribError}</span>
            </div>
          )}

          <form onSubmit={handleSaveContribution} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="contrib-amount">Nominal (Rp)</Label>
              <Input
                id="contrib-amount"
                type="number"
                min={1}
                placeholder="Contoh: 100000"
                value={contribAmount}
                onChange={(e) => setContribAmount(e.target.value)}
                className="font-heading font-bold text-lg h-11"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="contrib-wallet">Dompet Terkait (Opsional)</Label>
                <Select
                  value={contribWalletId}
                  onValueChange={setContribWalletId}
                >
                  <SelectTrigger id="contrib-wallet">
                    <SelectValue placeholder="Pilih dompet" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Tidak ditentukan</SelectItem>
                    {wallets.map((w) => (
                      <SelectItem key={w.id} value={w.id}>
                        {w.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contrib-date">Tanggal</Label>
                <Input
                  id="contrib-date"
                  type="date"
                  value={contribDate}
                  onChange={(e) => setContribDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contrib-note">Catatan (Opsional)</Label>
              <Input
                id="contrib-note"
                placeholder="Misal: Sisihan uang saku minggu ini"
                value={contribNote}
                onChange={(e) => setContribNote(e.target.value)}
                maxLength={250}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setContribDialogOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant={contribType === "deposit" ? "mint" : "orange"}
                disabled={contribSubmitting}
              >
                {contribSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memproses...
                  </>
                ) : contribType === "deposit" ? (
                  "Simpan Alokasi"
                ) : (
                  "Tarik Dana"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Konfirmasi Hapus Target */}
      <Dialog
        open={Boolean(deleteGoalTarget)}
        onOpenChange={(open) => !open && setDeleteGoalTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Target Tabungan?</DialogTitle>
            <DialogDescription>
              Target &quot;{deleteGoalTarget?.name}&quot; dan seluruh riwayat
              menabungnya akan dihapus. Saldo dompetmu tidak akan berkurang.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteGoalTarget(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={handleDeleteGoal}
              disabled={deletingGoal}
            >
              {deletingGoal ? (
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
