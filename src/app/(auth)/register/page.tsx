"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (fullName.trim().length < 2) {
      setError("Nama lengkap minimal 2 karakter.");
      return;
    }

    if (password.length < 6) {
      setError("Kata sandi minimal 6 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const siteUrl =
        process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo: `${siteUrl}/auth/callback`,
        },
      });

      if (signUpError) {
        if (signUpError.message.includes("already registered")) {
          setError("Email ini sudah terdaftar. Silakan masuk.");
        } else {
          setError(signUpError.message);
        }
        return;
      }

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setSuccessMsg(
          "Akun berhasil dibuat! Silakan cek kotak masuk emailmu untuk mengonfirmasi pendaftaran sebelum masuk."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mendaftar. Coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white border border-[#241A16] rounded-xl p-6 sm:p-8">
      <div className="mb-6">
        <span className="inline-block bg-[#FCECD4] text-[#241A16] text-xs font-semibold px-2.5 py-0.5 rounded-full border border-[#241A16]/20 mb-3">
          Mulai perjalanan finansialmu
        </span>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#241A16]">
          Buat akun sakuin.
        </h1>
        <p className="text-sm text-[#6E5E56] mt-1.5">
          Gratis untuk mahasiswa dan anak muda. Catat pengeluaran dalam hitungan detik.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#C94A38]/40 bg-[#FBE9E7] px-3.5 py-3 text-sm text-[#C94A38]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMsg ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-[#2A7B6F]/40 bg-[#E3F3F0] px-4 py-3.5 text-sm text-[#2A7B6F]">
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">Ke Halaman Masuk</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Nama Lengkap</Label>
            <Input
              id="fullName"
              type="text"
              placeholder="Contoh: Raka Pratama"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              autoComplete="name"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Kata Sandi</Label>
            <Input
              id="password"
              type="password"
              placeholder="Minimal 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Konfirmasi Kata Sandi</Label>
            <Input
              id="confirmPassword"
              type="password"
              placeholder="Ulangi kata sandi"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
            />
          </div>

          <Button
            type="submit"
            variant="mint"
            className="w-full h-11 mt-2"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Mendaftarkan...
              </>
            ) : (
              "Mulai Mencatat"
            )}
          </Button>
        </form>
      )}

      <div className="mt-6 pt-5 border-t border-[#E2D5C5] text-center text-sm text-[#6E5E56]">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-semibold text-[#241A16] underline underline-offset-4 hover:text-[#E99B35]"
        >
          Masuk di sini
        </Link>
      </div>
    </div>
  );
}
