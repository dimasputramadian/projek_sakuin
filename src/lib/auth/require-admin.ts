import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { normalizeUserRole } from "@/lib/auth/role";
import type { UserRole } from "@/types/database";

/**
 * Satu-satunya sumber pemeriksaan role di server.
 * Hasil di-cache per render pass agar layout dan page tidak melakukan
 * query yang sama berulang kali.
 */
export const getSessionUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, role: null as UserRole | null };
  }

  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  return {
    supabase,
    user,
    role: normalizeUserRole(data?.role),
  };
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
