import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { normalizeUserRole, roleHomePath } from "@/lib/auth/role";
import { safeInternalRedirect } from "@/lib/safe-redirect";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const requestedNext = searchParams.get("next");

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      let role = normalizeUserRole(null);

      if (data.user) {
        const { data: roleRow } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", data.user.id)
          .maybeSingle();

        role = normalizeUserRole(roleRow?.role);
      }

      const homePath = roleHomePath(role);
      // Hanya izinkan rute internal yang aman; tolak open redirect ke origin lain.
      let destination = requestedNext
        ? safeInternalRedirect(requestedNext, homePath)
        : homePath;

      // Member tidak boleh diarahkan ke area admin lewat parameter next.
      if (destination.startsWith("/admin") && role !== "admin") {
        destination = "/dashboard";
      }

      return NextResponse.redirect(new URL(destination, origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=auth_callback_failed", origin));
}
