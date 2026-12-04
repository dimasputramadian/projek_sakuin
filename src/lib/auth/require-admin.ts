import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, getUserRole } from "@/lib/auth/session";
import type { UserRole } from "@/types/database";

/**
 * Satu-satunya sumber pemeriksaan role di server.
 * Berbagi memoisasi per-render dengan `getCurrentUser`/`getUserRole`
 * (React cache) agar layout dan page tidak melakukan query yang sama
 * berulang kali pada satu permintaan. Bukan cache lintas permintaan.
 */
export const getSessionUser = cache(async () => {
  const user = await getCurrentUser();

  if (!user) {
    return { supabase: null, user: null, role: null as UserRole | null };
  }

  const supabase = await createClient();
  const role = await getUserRole(user.id);

  return { supabase, user, role };
});

/**
 * Validasi role di server untuk seluruh halaman admin.
 * Layout saja tidak cukup karena Next.js dapat merender page tanpa
 * me-render ulang layout pada navigasi client-side.
 */
export async function requireAdmin(redirectTo = "/admin") {
  const { user, role } = await getSessionUser();

  if (!user) {
    redirect(`/login?redirect=${encodeURIComponent(redirectTo)}`);
  }

  if (role !== "admin") {
    redirect("/dashboard");
  }

  return { user, role };
}
