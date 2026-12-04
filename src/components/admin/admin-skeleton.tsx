function SkeletonBlock({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-[#E9DDCE] ${className}`}
    />
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-live="polite">
      <span className="sr-only">Memuat ringkasan admin...</span>

      <div className="pb-6 border-b border-[#241A16]/15 space-y-2">
        <SkeletonBlock className="h-3 w-32" />
        <SkeletonBlock className="h-9 w-64 max-w-full" />
        <SkeletonBlock className="h-4 w-96 max-w-full" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-[#241A16]/15 bg-white p-4 space-y-3"
          >
            <SkeletonBlock className="h-3 w-20" />
            <SkeletonBlock className="h-8 w-16" />
            <SkeletonBlock className="h-3 w-24" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-[#241A16]/15 bg-white p-6 space-y-4">
          <SkeletonBlock className="h-5 w-48" />
          <SkeletonBlock className="h-3 w-64 max-w-full" />
          <SkeletonBlock className="h-56 w-full" />
        </div>
        <div className="lg:col-span-5 rounded-xl border border-[#241A16]/15 bg-white p-6 space-y-4">
          <SkeletonBlock className="h-5 w-36" />
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <SkeletonBlock className="h-9 w-9 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <SkeletonBlock className="h-3 w-32" />
                <SkeletonBlock className="h-3 w-44 max-w-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminUsersSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Memuat daftar pengguna...</span>

      <div className="pb-6 border-b border-[#241A16]/15 space-y-2">
        <SkeletonBlock className="h-3 w-32" />
        <SkeletonBlock className="h-9 w-64 max-w-full" />
        <SkeletonBlock className="h-4 w-96 max-w-full" />
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <SkeletonBlock className="h-10 flex-1" />
        <SkeletonBlock className="h-10 w-32" />
        <SkeletonBlock className="h-10 w-24" />
      </div>

      <div className="rounded-xl border border-[#241A16]/15 bg-white overflow-hidden">
        <div className="h-11 bg-[#FBF6EE] border-b border-[#E2D5C5]" />
        <div className="divide-y divide-[#E2D5C5]">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 px-5 py-4">
              <SkeletonBlock className="h-9 w-9 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <SkeletonBlock className="h-3 w-40 max-w-full" />
                <SkeletonBlock className="h-3 w-56 max-w-full" />
              </div>
              <SkeletonBlock className="h-6 w-16 rounded-full" />
              <SkeletonBlock className="hidden sm:block h-3 w-24" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminUserDetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Memuat detail pengguna...</span>

      <div className="flex gap-1.5">
        <SkeletonBlock className="h-3 w-16" />
        <SkeletonBlock className="h-3 w-16" />
        <SkeletonBlock className="h-3 w-24" />
      </div>

      <div className="pb-6 border-b border-[#241A16]/15 space-y-2">
        <SkeletonBlock className="h-3 w-36" />
        <SkeletonBlock className="h-9 w-72 max-w-full" />
        <SkeletonBlock className="h-4 w-52 max-w-full" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-[#241A16]/15 bg-white p-6 space-y-5">
          <div className="flex items-center gap-4">
            <SkeletonBlock className="h-16 w-16 rounded-full" />
            <div className="space-y-2">
              <SkeletonBlock className="h-5 w-40" />
              <SkeletonBlock className="h-5 w-16 rounded-full" />
            </div>
          </div>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-1.5">
              <SkeletonBlock className="h-3 w-24" />
              <SkeletonBlock className="h-4 w-48 max-w-full" />
            </div>
          ))}
        </div>
        <div className="lg:col-span-7 space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-[#E2D5C5] bg-white p-5 space-y-2"
            >
              <SkeletonBlock className="h-5 w-40" />
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
