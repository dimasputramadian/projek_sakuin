import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { normalizeUserRole } from "@/lib/auth/role";
import { PrivacyProvider } from "@/components/providers/privacy-provider";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  // Admin tidak boleh masuk halaman member
  if (normalizeUserRole(roleRow?.role) === "admin") {
    redirect("/admin");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, hide_balances")
    .eq("id", user.id)
    .maybeSingle();

  const fullName =
    profile?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    "";

  const hideBalances = profile?.hide_balances ?? false;

  return (
    <PrivacyProvider
      initialHidden={hideBalances}
      userId={user.id}
    >
      <AppShell
        fullName={fullName}
        email={user.email ?? ""}
      >
        {children}
      </AppShell>
    </PrivacyProvider>
  );
}