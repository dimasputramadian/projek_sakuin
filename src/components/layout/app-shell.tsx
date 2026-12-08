"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { usePrivacy } from "@/components/providers/privacy-provider";
import { usePwa } from "@/components/pwa/pwa-provider";
import { Tooltip } from "@/components/ui/tooltip";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Target,
  BarChart3,
  PiggyBank,
  Settings,
  Plus,
  Eye,
  EyeOff,
  LogOut,
  WifiOff,
  MessageSquareText,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transaksi", label: "Transaksi", icon: ArrowLeftRight },
  { href: "/dompet", label: "Dompet", icon: Wallet },
  { href: "/tabungan", label: "Tabungan", icon: Target },
  { href: "/laporan", label: "Laporan", icon: BarChart3 },
  { href: "/anggaran", label: "Anggaran", icon: PiggyBank },
  { href: "/masukan", label: "Masukan", icon: MessageSquareText },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
] as const;

const MOBILE_NAV_ITEMS = NAV_ITEMS.slice(0, 5);

export function AppShell({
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
  const { hideBalances, toggleHideBalances } = usePrivacy();
  const { isOnline } = usePwa();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const displayName = fullName || email.split("@")[0] || "Pengguna";

  return (
    <div className="min-h-screen bg-[#FAF2E8] text-[#241A16] flex flex-col lg:flex-row">
      {/* Desktop Minimalist Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#241A16]/15 bg-[#FAF2E8] px-4 py-6 justify-between z-20">
        <div className="space-y-6">
          <div className="px-2 flex items-center justify-between">
            <Logo href="/dashboard" size="md" />
            <Tooltip
              label={
                hideBalances ? "Tampilkan nominal" : "Sembunyikan nominal"
              }
            >
              <button
                type="button"
                onClick={toggleHideBalances}
                aria-label={
                  hideBalances ? "Tampilkan nominal" : "Sembunyikan nominal"
                }
                className="p-2 rounded-lg border border-[#241A16]/15 bg-white hover:bg-[#F3E7D7] transition-colors cursor-pointer"
              >
                {hideBalances ? (
                  <EyeOff className="h-4 w-4 text-[#241A16]" />
                ) : (
                  <Eye className="h-4 w-4 text-[#241A16]" />
                )}
              </button>
            </Tooltip>
          </div>

          <Link
            href="/transaksi?tambah=1"
            className="flex items-center justify-center gap-2 w-full h-10 rounded-lg bg-[#9ACEC8] border border-[#241A16] text-sm font-semibold text-[#241A16] hover:bg-[#88C2BB] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Catat Transaksi
          </Link>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    isActive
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

        </div>

        <div className="pt-4 border-t border-[#E2D5C5] space-y-3">
          <div className="px-2">
            <p className="text-sm font-semibold text-[#241A16] truncate">
              {displayName}
            </p>
            <p className="text-xs text-[#6E5E56] truncate">{email}</p>
          </div>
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

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-20 bg-[#FAF2E8]/95 border-b border-[#241A16]/15 pt-[env(safe-area-inset-top)] px-4 min-h-14 flex items-center justify-between">
        <Logo href="/dashboard" size="sm" />
        <div className="flex items-center gap-2">
          <Tooltip
            label={hideBalances ? "Tampilkan nominal" : "Sembunyikan nominal"}
          >
            <button
              type="button"
              onClick={toggleHideBalances}
              aria-label={
                hideBalances ? "Tampilkan nominal" : "Sembunyikan nominal"
              }
              className="p-2 rounded-lg border border-[#241A16]/15 bg-white text-[#241A16] cursor-pointer"
            >
              {hideBalances ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </Tooltip>
          <Tooltip label="Kelola anggaran">
            <Link
              href="/anggaran"
              aria-label="Kelola anggaran"
              className={cn(
                "p-2 rounded-lg border border-[#241A16]/15 transition-colors",
                pathname.startsWith("/anggaran")
                  ? "bg-[#241A16] text-[#FAF2E8]"
                  : "bg-white text-[#241A16]"
              )}
            >
              <PiggyBank className="h-4 w-4" />
            </Link>
          </Tooltip>
          <Tooltip label="Kirim masukan">
            <Link
              href="/masukan"
              aria-label="Kirim masukan"
              className={cn(
                "p-2 rounded-lg border border-[#241A16]/15 transition-colors",
                pathname.startsWith("/masukan")
                  ? "bg-[#241A16] text-[#FAF2E8]"
                  : "bg-white text-[#241A16]"
              )}
            >
              <MessageSquareText className="h-4 w-4" />
            </Link>
          </Tooltip>
          <Tooltip label="Pengaturan aplikasi">
            <Link
              href="/pengaturan"
              aria-label="Pengaturan aplikasi"
              className={cn(
                "p-2 rounded-lg border border-[#241A16]/15 transition-colors",
                pathname.startsWith("/pengaturan")
                  ? "bg-[#241A16] text-[#FAF2E8]"
                  : "bg-white text-[#241A16]"
              )}
            >
              <Settings className="h-4 w-4" />
            </Link>
          </Tooltip>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-10">
        {!isOnline && (
          <div
            role="status"
            className="bg-[#FCECD4] border-b border-[#241A16]/20 px-4 py-2.5 text-xs sm:text-sm text-[#241A16] flex items-center justify-center gap-2"
          >
            <WifiOff className="h-4 w-4 shrink-0 text-[#C94A38]" />
            <span>
              <strong>Kamu sedang offline.</strong> Transaksi dan perubahan saldo
              dinonaktifkan sementara untuk menjaga konsistensi saldo.
            </span>
          </div>
        )}
        <div
          key={pathname}
          className="animate-page-enter max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
        >
          {children}
        </div>
      </main>

      {/* Mobile Floating Quick-Add Button */}
      <Link
        href="/transaksi?tambah=1"
        aria-label="Tambah transaksi baru"
        className="lg:hidden fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 h-12 px-4 rounded-full bg-[#E99B35] border border-[#241A16] text-[#241A16] font-semibold text-sm flex items-center gap-1.5 shadow-[2px_2px_0px_#241A16] active:translate-y-0.5"
      >
        <Plus className="h-4 w-4" />
        <span>Catat</span>
      </Link>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi utama"
        className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-[#FAF2E8] border-t border-[#241A16]/20 min-h-16 pb-[env(safe-area-inset-bottom)] px-1 grid grid-cols-5 items-center"
      >
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium transition-colors",
                isActive ? "text-[#241A16] font-bold" : "text-[#6E5E56]"
              )}
            >
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full transition-colors",
                  isActive ? "bg-[#9ACEC8] text-[#241A16]" : "bg-transparent"
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
