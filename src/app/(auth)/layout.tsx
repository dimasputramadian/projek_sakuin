import { Logo } from "@/components/brand/logo";
import { PageTransition } from "@/components/layout/page-transition";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#FAF2E8] flex flex-col justify-between px-4 py-6 sm:px-6">
      <header className="max-w-md w-full mx-auto flex items-center justify-between">
        <Logo href="/" size="md" />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6E5E56] hover:text-[#241A16] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Beranda
        </Link>
      </header>

      <main className="max-w-md w-full mx-auto my-8">
        <PageTransition>{children}</PageTransition>
      </main>

      <footer className="max-w-md w-full mx-auto text-center text-xs text-[#6E5E56] py-2">
        © <span suppressHydrationWarning>{new Date().getFullYear()}</span> sakuin. — Catat uangmu tanpa ribet.
      </footer>
    </div>
  );
}
