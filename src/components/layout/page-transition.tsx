"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Membungkus konten halaman dengan animasi masuk yang ringan
 * (fade + slide-up berbasis transform/opacity).
 *
 * `key={pathname}` membuat React me-remount wrapper setiap kali rute
 * berubah, sehingga animasi diputar ulang tanpa perlu state, timer,
 * atau event listener tambahan. Preferensi `prefers-reduced-motion`
 * ditangani lewat CSS di globals.css.
 */
export function PageTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <div key={pathname} className={cn("animate-page-enter", className)}>
      {children}
    </div>
  );
}
