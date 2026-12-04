import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FeedbackCategory, FeedbackStatus } from "@/types/database";

function buildHref({
  page,
  search,
  category,
  rating,
  status,
}: {
  page: number;
  search: string;
  category: FeedbackCategory | null;
  rating: number | null;
  status: FeedbackStatus | null;
}): string {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (category) params.set("category", category);
  if (rating) params.set("rating", String(rating));
  if (status) params.set("status", status);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `/admin/feedback?${query}` : "/admin/feedback";
}

export function FeedbackPagination({
  page,
  totalPages,
  total,
  pageSize,
  search,
  category,
  rating,
  status,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  search: string;
  category: FeedbackCategory | null;
  rating: number | null;
  status: FeedbackStatus | null;
}) {
  if (total === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const firstPage = Math.max(1, Math.min(page - 2, totalPages - 4));
  const lastPage = Math.min(totalPages, firstPage + 4);
  const pages = Array.from(
    { length: lastPage - firstPage + 1 },
    (_, index) => firstPage + index
  );

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#E2D5C5]">
      <p className="text-xs text-[#6E5E56] tabular-nums">
        Menampilkan {start}–{end} dari {total.toLocaleString("id-ID")} masukan
      </p>

      <nav
        aria-label="Navigasi halaman feedback"
        className="flex items-center gap-1"
      >
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link
              href={buildHref({
                page: page - 1,
                search,
                category,
                rating,
                status,
              })}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Sebelumnya
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            <ChevronLeft className="h-3.5 w-3.5" />
            Sebelumnya
          </Button>
        )}

        <div className="hidden sm:flex items-center gap-1 mx-1">
          {pages.map((pageNumber) => (
            <Link
              key={pageNumber}
              href={buildHref({
                page: pageNumber,
                search,
                category,
                rating,
                status,
              })}
              aria-current={pageNumber === page ? "page" : undefined}
              className={cn(
                "h-8 min-w-8 px-2 inline-flex items-center justify-center rounded-lg text-xs font-semibold border transition-colors",
                pageNumber === page
                  ? "bg-[#241A16] text-[#FAF2E8] border-[#241A16]"
                  : "bg-white text-[#6E5E56] border-[#E2D5C5] hover:bg-[#F3E7D7]"
              )}
            >
              {pageNumber}
            </Link>
          ))}
        </div>

        {page < totalPages ? (
          <Button asChild variant="outline" size="sm">
            <Link
              href={buildHref({
                page: page + 1,
                search,
                category,
                rating,
                status,
              })}
            >
              Berikutnya
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Berikutnya
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        )}
      </nav>
    </div>
  );
}
