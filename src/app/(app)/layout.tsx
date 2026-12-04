import { redirect } from "next/navigation";
import {
  getCurrentProfile,
  getCurrentUser,
  getUserRole,
} from "@/lib/auth/session";
import { PrivacyProvider } from "@/components/providers/privacy-provider";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Pemeriksaan autentikasi per-permintaan; hasil di-memoize per render
  // (React cache) sehingga tidak diulang di layout/page pada satu navigasi.
  // Middleware tetap memverifikasi sesi secara independen + RLS di database.
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  // Role & profil tidak saling bergantung -> jalankan paralel.
  const [role, profile] = await Promise.all([
    getUserRole(user.id),
    getCurrentProfile(user.id),
  ]);

  // Admin tidak boleh masuk halaman member
  if (role === "admin") {
    redirect("/admin");
  }

  const fullName =
    profile.fullName ||
    (user.user_metadata?.full_name as string | undefined) ||
    "";

  return (
    <PrivacyProvider
      initialHidden={profile.hideBalances}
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
