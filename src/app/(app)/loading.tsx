// Skeleton navigasi: tampil instan saat server merender halaman baru,
// menghindari layar kosong & CLS pada navigasi antar halaman.
export default function AppLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div className="space-y-2">
          <div className="h-3 w-24 rounded bg-[#E2D5C5] animate-pulse" />
          <div className="h-9 w-48 rounded bg-[#E2D5C5] animate-pulse" />
        </div>
        <div className="h-9 w-32 rounded-lg bg-[#E2D5C5] animate-pulse" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-24 rounded-xl bg-white/60 border border-[#E2D5C5] animate-pulse" />
        ))}
      </div>
      <div className="h-72 rounded-xl bg-white/60 border border-[#E2D5C5] animate-pulse" />
    </div>
  );
}
