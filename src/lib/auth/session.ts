import { cache } from "react";
import type { AuthUser } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { normalizeUserRole } from "@/lib/auth/role";
import type { UserRole } from "@/types/database";

/**
 * Sumber tunggal data sesi permintaan di sisi server.
 *
 * Semua helper di sini dibungkus `React.cache()`: dalam satu render pass
 * (middleware tetap terpisah; layout + page + RPC server di RSC tree sama),
 * pemeriksaan autentikasi & query yang identik hanya dijalankan SEKALI,
 * bukan berulang untuk setiap layout/page yang membutuhkannya.
 *
 * Catatan keamanan:
 * - `cache()` HANYA per-permintaan (per render), BUKAN cache lintas permintaan
 *   atau lintas pengguna. Tidak ada shared caching untuk data pribadi.
 * - Verifikasi otorisasi tetap di server; RLS di PostgreSQL tetap berlaku
 *   untuk setiap query. Middleware tetap memverifikasi sesi secara independen.
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ?? null;
});

/** Role aplikasi dari tabel `user_roles`; default `member`. */
export const getUserRole = cache(async (userId: string): Promise<UserRole> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();
  return normalizeUserRole(data?.role);
});

export interface CurrentUserProfile {
  fullName: string;
  hideBalances: boolean;
}

/** Profil ringan untuk shell aplikasi (`full_name`, `hide_balances`). */
export const getCurrentProfile = cache(
  async (userId: string): Promise<CurrentUserProfile> => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("profiles")
      .select("full_name, hide_balances")
      .eq("id", userId)
      .maybeSingle();
    return {
      fullName: data?.full_name ?? "",
      hideBalances: data?.hide_balances ?? false,
    };
  }
);
