"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Wallet,
  LogOut,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Pengguna", icon: Users, exact: false },
] as const;

export function AdminShell({
  fullName,
  email,
  children,
}: {
  fullName: string;
  email: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const displayName = fullName || email.split("@")[0] || "Admin";
  const initial = displayName.slice(0, 1).toUpperCase();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  function isActive(href: string, exact: boolean) {
    return exact
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-screen bg-[#FAF2E8] text-[#241A16] lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#241A16]/15 bg-[#FAF2E8] px-4 py-6 justify-between z-20">
        <div className="space-y-7">
          <div className="px-2">
            <div className="flex items-center gap-2">
              <Logo href="/admin" size="md" />
              <span className="rounded-full border border-[#241A16] bg-[#241A16] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FAF2E8]">
                Admin
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#6E5E56]">
              Ruang kerja administrator
            </p>
          </div>

          <nav aria-label="Navigasi admin" className="space-y-1">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    active
                      ? "bg-[#241A16] text-[#FAF2E8] font-semibold"
                      : "text-[#6E5E56] hover:bg-[#F3E7D7] hover:text-[#241A16]"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="px-3 py-3 rounded-xl border border-[#E2D5C5] bg-white/70">
            <div className="flex items-center gap-2 text-[#2A7B6F]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span className="text-xs font-semibold">Akses terbatas</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#6E5E56]">
              Data keuangan pribadi pengguna tidak ditampilkan di area admin.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E2D5C5] space-y-3">
          <div className="flex items-center gap-2.5 px-1">
            <span className="h-9 w-9 rounded-full bg-[#9ACEC8] border border-[#241A16]/20 flex items-center justify-center text-sm font-bold shrink-0">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#241A16] truncate">
                {displayName}
              </p>
              <p className="text-xs text-[#6E5E56] truncate">{email}</p>
            </div>
          </div>

          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm font-medium text-[#241A16] hover:bg-[#F3E7D7] transition-colors"
          >
            <Wallet className="h-4 w-4" />
            <span>Dashboard Keuangan</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm font-medium text-[#C94A38] hover:bg-[#FBE9E7] transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="lg:hidden sticky top-0 z-20 bg-[#FAF2E8]/95 border-b border-[#241A16]/15 pt-[env(safe-area-inset-top)]">
        <div className="px-4 min-h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Logo href="/admin" size="sm" />
            <span className="rounded-full border border-[#241A16] bg-[#241A16] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FAF2E8]">
              Admin
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              href="/dashboard"
              aria-label="Kembali ke dashboard keuangan"
              className="p-2 rounded-lg border border-[#241A16]/15 bg-white text-[#241A16]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar"
              className="p-2 rounded-lg border border-[#241A16]/15 bg-white text-[#C94A38] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        <nav
          aria-label="Navigasi admin mobile"
          className="px-4 pb-2.5 flex items-center gap-2"
        >
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors",
                  active
                    ? "bg-[#241A16] text-[#FAF2E8] border-[#241A16]"
                    : "bg-white text-[#6E5E56] border-[#E2D5C5]"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold border border-[#E2D5C5] bg-white text-[#6E5E56]"
          >
            <Wallet className="h-3.5 w-3.5" />
            Keuangan
          </Link>
        </nav>
      </header>

      <main className="flex-1 lg:pl-64 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
