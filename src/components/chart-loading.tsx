/**
 * Placeholder grafik dengan tinggi final yang dipesan lebih dulu
 * agar lazy-loading Recharts tidak menyebabkan CLS.
 */
export function ChartLoading({ heightClass = "h-72" }: { heightClass?: string }) {
  return (
    <div
      className={`${heightClass} w-full animate-pulse rounded-lg border border-[#E2D5C5] bg-[#F3E7D7]/40`}
      aria-hidden="true"
    />
  );
}
