"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { normalizeUserRole, roleHomePath } from "@/lib/auth/role";
import { safeInternalRedirect } from "@/lib/safe-redirect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, AlertCircle } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRedirect = searchParams.get("redirect");
  const redirectTo = safeInternalRedirect(requestedRedirect, "/dashboard");
  const callbackError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    callbackError ? "Tautan verifikasi tidak valid atau sudah kedaluwarsa." : null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError) {
        if (signInError.message.includes("Invalid login credentials")) {
          setError("Email atau kata sandi salah. Periksa kembali datamu.");
        } else if (signInError.message.includes("Email not confirmed")) {
          setError("Email belum dikonfirmasi. Cek kotak masuk emailmu terlebih dahulu.");
        } else {
          setError(signInError.message);
        }
        return;
      }

      const { data: roleRow } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", signInData.user.id)
        .maybeSingle();

      const role = normalizeUserRole(roleRow?.role);
      const homePath = roleHomePath(role);

      // Hormati tujuan awal hanya jika diizinkan role. Tanpa `redirect`,
      // admin diarahkan ke /admin dan member ke /dashboard.
      let destination = requestedRedirect ? redirectTo : homePath;
      if (destination.startsWith("/admin") && role !== "admin") {
        destination = "/dashboard";
      }

      router.push(destination);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat masuk. Coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white border border-[#241A16] rounded-xl p-6 sm:p-8">
      <div className="mb-6">
        <span className="inline-block bg-[#9ACEC8] text-[#241A16] text-xs font-semibold px-2.5 py-0.5 rounded-full border border-[#241A16]/20 mb-3">
          Selamat datang kembali
        </span>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#241A16]">
          Masuk ke akunmu
        </h1>
        <p className="text-sm text-[#6E5E56] mt-1.5">
          Lanjutkan mencatat pemasukan, pengeluaran, dan target tabunganmu.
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

      <form onSubmit={handleSubmit} className="space-y-4">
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
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Kata Sandi</Label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[#6E5E56] hover:text-[#241A16] underline underline-offset-4"
            >
              Lupa kata sandi?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>

        <Button
          type="submit"
          className="w-full h-11 mt-2"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memproses...
            </>
          ) : (
            "Masuk"
          )}
        </Button>
      </form>

      <div className="mt-6 pt-5 border-t border-[#E2D5C5] text-center text-sm text-[#6E5E56]">
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="font-semibold text-[#241A16] underline underline-offset-4 hover:text-[#E99B35]"
        >
          Daftar sekarang
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-[#241A16] rounded-xl p-8 text-center text-sm text-[#6E5E56]">
          Memuat halaman masuk...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
