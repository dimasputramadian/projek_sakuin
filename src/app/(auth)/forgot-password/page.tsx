"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const siteUrl =
        process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
        }
      );

      if (resetError) {
        setError(resetError.message);
        return;
      }

      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengirim email pemulihan. Coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white border border-[#241A16] rounded-xl p-6 sm:p-8">
      <div className="mb-6">
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#241A16]">
          Lupa kata sandi?
        </h1>
        <p className="text-sm text-[#6E5E56] mt-1.5">
          Masukkan email yang terdaftar. Kami akan mengirimkan tautan untuk mengatur ulang kata sandimu.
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

      {sent ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-[#2A7B6F]/40 bg-[#E3F3F0] px-4 py-3.5 text-sm text-[#2A7B6F]">
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            <span>
              Tautan pemulihan telah dikirim ke <strong>{email}</strong>. Periksa kotak masuk atau folder spam.
            </span>
          </div>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">Kembali ke Halaman Masuk</Link>
          </Button>
        </div>
      ) : (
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

          <Button type="submit" className="w-full h-11" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Mengirim...
              </>
            ) : (
              "Kirim Tautan Pemulihan"
            )}
          </Button>
        </form>
      )}

      <div className="mt-6 pt-5 border-t border-[#E2D5C5] text-center text-sm text-[#6E5E56]">
        Ingat kata sandimu?{" "}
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
