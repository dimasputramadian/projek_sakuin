import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getCurrentProfile } from "@/lib/auth/session";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Admin",
    template: "%s | Admin sakuin.",
  },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireAdmin();

  // `getCurrentProfile` di-memoize per render; query yang sama tidak diulang.
  const profile = await getCurrentProfile(user.id);

  const fullName =
    profile.fullName ||
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Admin";

  return (
    <AdminShell fullName={fullName} email={user.email ?? ""}>
      {children}
    </AdminShell>
  );
}
