"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { usePrivacy } from "@/components/providers/privacy-provider";
import { InstallSection } from "@/components/pwa/install-section";
import { Category, CategoryType } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
  LogOut,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";

export function SettingsClient() {
  const router = useRouter();
  const { hideBalances, toggleHideBalances } = usePrivacy();

  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  // Add category
  const [catName, setCatName] = useState("");
  const [catType, setCatType] = useState<CategoryType>("expense");
  const [addingCat, setAddingCat] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      // `getSession` lokal (tanpa request jaringan); RLS tetap memverifikasi
      // identitas di server. Keamanan tidak dikurangi.
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return;

      setUserId(user.id);
      setEmail(user.email ?? "");

      const [profileRes, catRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle(),
        supabase.from("categories").select("*").order("type").order("name"),
      ]);

      setFullName(
        profileRes.data?.full_name ||
          (user.user_metadata?.full_name as string) ||
          ""
      );
      setCategories((catRes.data ?? []) as Category[]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function run() {
      await loadSettings();
    }
    void run();
  }, [loadSettings]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);

    if (fullName.trim().length < 2) {
      setProfileErr("Nama lengkap minimal 2 karakter.");
      return;
    }

    setSavingProfile(true);
    try {
      const supabase = createClient();
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({ id: userId, full_name: fullName.trim() });
      if (profileError) throw profileError;

      await supabase.auth.updateUser({
        data: { full_name: fullName.trim() },
      });

      setProfileMsg("Profil berhasil diperbarui.");
      router.refresh();
    } catch (err) {
      setProfileErr(
        err instanceof Error ? err.message : "Gagal menyimpan profil."
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    setCatError(null);
    const trimmed = catName.trim();
    if (!trimmed) {
      setCatError("Nama kategori wajib diisi.");
      return;
    }

    setAddingCat(true);
    try {
      const supabase = createClient();
      const { error: insertError } = await supabase.from("categories").insert({
        user_id: userId,
        name: trimmed,
        type: catType,
        color: catType === "income" ? "#9ACEC8" : "#E99B35",
        is_default: false,
      });

      if (insertError) throw insertError;
      setCatName("");
      await loadSettings();
    } catch (err) {
      setCatError(
        err instanceof Error ? err.message : "Gagal menambahkan kategori."
      );
    } finally {
      setAddingCat(false);
    }
  }

  async function handleDeleteCategory(id: string) {
    const supabase = createClient();
    await supabase.from("categories").delete().eq("id", id);
    await loadSettings();
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-32 rounded-xl bg-white/60 border border-[#E2D5C5] animate-pulse" />
        <div className="h-48 rounded-xl bg-white/60 border border-[#E2D5C5] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-3xl">
      {/* Header */}
      <div className="pb-6 border-b border-[#241A16]/15">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
          Preferensi & Akun
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
          Pengaturan
        </h1>
      </div>

      {/* Profil Pengguna */}
      <section className="rounded-xl border border-[#241A16] bg-white p-6 space-y-5">
        <div>
          <h2 className="font-heading text-xl font-bold text-[#241A16]">
            Profil Pengguna
          </h2>
          <p className="text-sm text-[#6E5E56]">
            Perbarui nama tampilan dan preferensi privasi saldo.
          </p>
        </div>

        {profileErr && (
          <div className="flex items-center gap-2 rounded-lg border border-[#C94A38]/40 bg-[#FBE9E7] px-3 py-2 text-xs text-[#C94A38]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{profileErr}</span>
          </div>
        )}

        {profileMsg && (
          <div className="flex items-center gap-2 rounded-lg border border-[#2A7B6F]/40 bg-[#E3F3F0] px-3 py-2 text-xs text-[#2A7B6F]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{profileMsg}</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Nama Lengkap</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email Akun</Label>
              <Input id="email" value={email} disabled />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={toggleHideBalances}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#241A16] hover:underline cursor-pointer"
            >
              {hideBalances ? (
                <>
                  <EyeOff className="h-4 w-4" />
                  Nominal saldo saat ini disembunyikan
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" />
                  Nominal saldo saat ini terlihat
                </>
              )}
            </button>

            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                "Simpan Profil"
              )}
            </Button>
          </div>
        </form>
      </section>

      {/* Kelola Kategori */}
      <section className="rounded-xl border border-[#241A16]/25 bg-white p-6 space-y-5">
        <div>
          <h2 className="font-heading text-xl font-bold text-[#241A16]">
            Kategori Transaksi
          </h2>
          <p className="text-sm text-[#6E5E56]">
            Tambahkan kategori khusus sesuai kebutuhanmu.
          </p>
        </div>

        {catError && (
          <div className="flex items-center gap-2 rounded-lg border border-[#C94A38]/40 bg-[#FBE9E7] px-3 py-2 text-xs text-[#C94A38]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{catError}</span>
          </div>
        )}

        <form
          onSubmit={handleAddCategory}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <Input
            placeholder="Nama kategori baru..."
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            maxLength={50}
            className="flex-1"
          />
          <Select
            value={catType}
            onValueChange={(v) => setCatType(v as CategoryType)}
          >
            <SelectTrigger className="sm:w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="expense">Pengeluaran</SelectItem>
              <SelectItem value="income">Pemasukan</SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit" variant="mint" disabled={addingCat}>
            <Plus className="h-4 w-4" />
            Tambah
          </Button>
        </form>

        <div className="flex flex-wrap gap-2 pt-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#241A16]/20 bg-[#FAF2E8] pl-3 pr-2 py-1 text-xs font-medium"
            >
              <span>{cat.name}</span>
              <Badge variant={cat.type === "income" ? "mint" : "orange"}>
                {cat.type === "income" ? "Masuk" : "Keluar"}
              </Badge>
              {!cat.is_default && (
                <Tooltip label={`Hapus kategori ${cat.name}`}>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    aria-label={`Hapus kategori ${cat.name}`}
                    className="p-0.5 text-[#C94A38] hover:bg-[#FBE9E7] rounded-full cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </Tooltip>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Aplikasi & Instalasi PWA */}
      <InstallSection />

      {/* Privasi & Analitik */}
      <section className="rounded-xl border border-[#241A16]/25 bg-[#FBF6EE] p-6 space-y-3">
        <div className="flex items-start gap-3">
          <span className="h-9 w-9 rounded-lg bg-[#E1F2F0] text-[#2A7B6F] border border-[#241A16]/10 flex items-center justify-center shrink-0">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-heading text-xl font-bold text-[#241A16]">
              Privasi & Analitik
            </h2>
            <p className="text-sm text-[#6E5E56] mt-1 leading-relaxed">
              Sakuin mencatat kunjungan halaman secara terbatas untuk memahami
              halaman mana yang paling membantu dan mana yang perlu diperbaiki.
              Yang dicatat hanya path halaman publik/member, waktu kunjungan,
              dan ID akun (untuk pengguna login) atau ID pseudonim acak dalam
              cookie httpOnly dari server (untuk tamu).
            </p>
            <p className="text-sm text-[#6E5E56] mt-2 leading-relaxed">
              Sakuin tidak menyimpan isi transaksi, nominal saldo, query string,
              alamat IP, user agent, maupun fingerprint perangkat. Halaman admin,
              autentikasi, dan API tidak dilacak. Data analitik mentah hanya
              dapat dibaca admin melalui agregasi, bukan langsung dari browser.
            </p>
          </div>
        </div>
      </section>

      {/* Keluar Akun */}
      <section className="flex items-center justify-between pt-4 border-t border-[#241A16]/15">
        <div>
          <p className="text-sm font-semibold text-[#241A16]">Keluar dari akun</p>
          <p className="text-xs text-[#6E5E56]">
            Kamu bisa masuk kembali kapan saja dengan email dan kata sandimu.
          </p>
        </div>
        <Button type="button" variant="danger" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          Keluar
        </Button>
      </section>
    </div>
  );
}
