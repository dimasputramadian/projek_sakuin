type SupabasePageResult<T> = {
  data: T[] | null;
  error: unknown;
};

const DEFAULT_PAGE_SIZE = 1000;

/**
 * Mengambil semua baris dengan pagination PostgREST/Supabase, bukan hanya
 * halaman pertama (default batas server biasanya 1000 baris). Order harus
 * stabil dari pemanggil agar pagination tidak melompat/duplikat.
 *
 * Berhenti hanya setelah halaman kosong, sehingga tetap benar meskipun server
 * membatasi halaman menjadi lebih kecil dari pageSize.
 */
export async function fetchAllPages<T>(
  queryFactory: (from: number, to: number) => PromiseLike<SupabasePageResult<T>>,
  pageSize = DEFAULT_PAGE_SIZE
): Promise<T[]> {
  if (!Number.isInteger(pageSize) || pageSize <= 0) {
    throw new Error("pageSize harus bilangan bulat positif.");
  }

  const rows: T[] = [];
  let from = 0;

  for (;;) {
    const { data, error } = await queryFactory(from, from + pageSize - 1);

    if (error) throw error;

    const page = data ?? [];
    if (page.length === 0) break;

    rows.push(...page);
    from += page.length;
  }

  return rows;
}
