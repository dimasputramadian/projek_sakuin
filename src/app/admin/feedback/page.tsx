import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronRight,
  Clock3,
  MessageSquareText,
  SearchX,
  Star,
  TimerReset,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  fetchAdminFeedback,
  fetchAdminFeedbackStats,
} from "@/lib/admin/feedback-data";
import {
  isFeedbackCategory,
  isFeedbackStatus,
} from "@/lib/feedback";
import { formatTanggalWaktu } from "@/lib/format";
import { formatAdminNumber } from "@/lib/admin/format";
import { FeedbackFilters } from "@/components/admin/feedback-filters";
import { FeedbackPagination } from "@/components/admin/feedback-pagination";
import {
  FeedbackCategoryBadge,
  FeedbackStatusBadge,
} from "@/components/feedback/feedback-badges";
import { RatingStars } from "@/components/feedback/rating-stars";
import { Button } from "@/components/ui/button";
import type {
  FeedbackCategory,
  FeedbackStatus,
} from "@/types/database";

export const metadata: Metadata = {
  title: "Kelola Feedback",
};

const PAGE_SIZE = 20;

type FeedbackSearchParams = {
  q?: string | string[];
  category?: string | string[];
  rating?: string | string[];
  status?: string | string[];
  page?: string | string[];
};

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function parsePage(value: string): number {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, 10_000);
}

function parseRating(value: string): number | null {
  const parsed = Number.parseInt(value, 10);
  return parsed >= 1 && parsed <= 5 ? parsed : null;
}

export default async function AdminFeedbackPage({
  searchParams,
}: {
  searchParams: Promise<FeedbackSearchParams>;
}) {
  await requireAdmin("/admin/feedback");

  const params = await searchParams;
  const search = firstValue(params.q).trim().slice(0, 120);
  const rawCategory = firstValue(params.category);
  const rawStatus = firstValue(params.status);
  const category: FeedbackCategory | null = isFeedbackCategory(rawCategory)
    ? rawCategory
    : null;
  const status: FeedbackStatus | null = isFeedbackStatus(rawStatus)
    ? rawStatus
    : null;
  const rating = parseRating(firstValue(params.rating));
  const requestedPage = parsePage(firstValue(params.page));

  const [stats, data] = await Promise.all([
    fetchAdminFeedbackStats(),
    fetchAdminFeedback({
      search,
      category,
      rating,
      status,
      page: requestedPage,
      pageSize: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  const page = Math.min(data.page, totalPages);
  const hasFilter =
    search.length > 0 ||
    category !== null ||
    rating !== null ||
    status !== null;

  const statCards = [
    {
      label: "Total Masukan",
      value: formatAdminNumber(stats.total),
      hint: "Seluruh feedback member",
      icon: MessageSquareText,
      tone: "mint" as const,
    },
    {
      label: "Rating Rata-rata",
      value:
        stats.total > 0
          ? stats.average_rating.toFixed(1).replace(".", ",")
          : "—",
      hint: "Skala 1–5 bintang",
      icon: Star,
      tone: "orange" as const,
    },
    {
      label: "Pending",
      value: formatAdminNumber(stats.pending),
      hint: "Belum ditinjau",
      icon: TimerReset,
      tone: "default" as const,
    },
    {
      label: "In Progress",
      value: formatAdminNumber(stats.in_progress),
      hint: "Sedang ditangani",
      icon: Clock3,
      tone: "default" as const,
    },
    {
      label: "Resolved",
      value: formatAdminNumber(stats.resolved),
      hint: "Sudah selesai",
      icon: CheckCircle2,
      tone: "mint" as const,
    },
  ];

  const iconTone = {
    mint: "bg-[#E1F2F0] text-[#2A7B6F]",
    orange: "bg-[#FCECD4] text-[#241A16]",
    default: "bg-[#F3E7D7] text-[#241A16]",
  };

  const emptyState = (
    <div className="py-16 px-6 text-center space-y-3">
      {hasFilter ? (
        <SearchX className="h-8 w-8 text-[#9A8A81] mx-auto" />
      ) : (
        <MessageSquareText className="h-8 w-8 text-[#9A8A81] mx-auto" />
      )}
      <div>
        <p className="font-heading text-lg font-bold text-[#241A16]">
          {hasFilter
            ? "Tidak ada masukan yang cocok."
            : "Belum ada masukan."}
        </p>
        <p className="text-sm text-[#6E5E56] mt-1">
          {hasFilter
            ? "Coba kata kunci lain atau reset filter kategori, rating, dan status."
            : "Feedback dari member akan muncul di sini setelah dikirim."}
        </p>
      </div>
      {hasFilter && (
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/feedback">Reset pencarian</Link>
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
            Admin • Masukan
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
            Kelola feedback
          </h1>
          <p className="text-sm text-[#6E5E56] mt-1.5 max-w-2xl">
            Tinjau rating, kategori, dan pesan member. Catatan admin bersifat
            internal dan tidak ditampilkan kepada pengirim.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="rounded-full border border-[#E2D5C5] bg-white px-3 py-1.5 text-xs font-semibold text-[#6E5E56] tabular-nums">
            {formatAdminNumber(stats.total)} masukan
          </span>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin">Ringkasan</Link>
          </Button>
        </div>
      </header>

      <section
        aria-label="Statistik feedback"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
      >
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-[#241A16]/15 bg-white p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5E56]">
                  {card.label}
                </p>
                <span
                  className={`h-8 w-8 rounded-lg border border-[#241A16]/10 flex items-center justify-center shrink-0 ${iconTone[card.tone]}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="font-heading text-3xl font-extrabold tabular-nums mt-2">
                {card.value}
              </p>
              <p className="text-[11px] text-[#6E5E56] mt-1">{card.hint}</p>
            </div>
          );
        })}
      </section>

      <section className="rounded-xl border border-[#241A16]/15 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#241A16]">
              Distribusi rating
            </h2>
            <p className="text-xs text-[#6E5E56]">
              Sebaran penilaian member dari seluruh masukan.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6E5E56]">
            <Star className="h-4 w-4 fill-[#E99B35] text-[#E99B35]" />
            {stats.total > 0
              ? `${stats.average_rating.toFixed(1).replace(".", ",")} / 5`
              : "Belum ada rating"}
          </div>
        </div>

        <div className="space-y-2.5">
          {([5, 4, 3, 2, 1] as const).map((stars) => {
            const count = stats.rating_counts[String(stars) as "1" | "2" | "3" | "4" | "5"];
            const percentage =
              stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;

            return (
              <div key={stars} className="flex items-center gap-3">
                <span className="w-12 shrink-0 text-xs font-semibold text-[#6E5E56] tabular-nums">
                  {stars} ★
                </span>
                <div className="h-2.5 flex-1 rounded-full bg-[#F3E7D7] border border-[#241A16]/10 overflow-hidden">
                  <div
                    className="h-full bg-[#E99B35]"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="w-20 shrink-0 text-right text-xs text-[#6E5E56] tabular-nums">
                  {formatAdminNumber(count)} ({percentage}%)
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <FeedbackFilters
        initialSearch={search}
        initialCategory={category ?? ""}
        initialRating={rating ? String(rating) : ""}
        initialStatus={status ?? ""}
      />

      <section className="rounded-xl border border-[#241A16]/15 bg-white overflow-hidden">
        {data.total > 0 && page < requestedPage ? (
          <div className="py-16 px-6 text-center space-y-3">
            <SearchX className="h-8 w-8 text-[#9A8A81] mx-auto" />
            <div>
              <p className="font-heading text-lg font-bold text-[#241A16]">
                Halaman tidak tersedia.
              </p>
              <p className="text-sm text-[#6E5E56] mt-1">
                Halaman {requestedPage} melewati jumlah halaman saat ini.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/feedback">Kembali ke halaman 1</Link>
            </Button>
          </div>
        ) : data.feedback.length === 0 ? (
          emptyState
        ) : (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  Daftar feedback member beserta rating, kategori, dan status
                </caption>
                <thead>
                  <tr className="border-b border-[#E2D5C5] bg-[#FBF6EE] text-left">
                    <th
                      scope="col"
                      className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#6E5E56]"
                    >
                      Pengguna
                    </th>
                    <th
                      scope="col"
                      className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#6E5E56]"
                    >
                      Rating
                    </th>
                    <th
                      scope="col"
                      className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#6E5E56]"
                    >
                      Kategori
                    </th>
                    <th
                      scope="col"
                      className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#6E5E56]"
                    >
                      Pesan
                    </th>
                    <th
                      scope="col"
                      className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#6E5E56]"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#6E5E56]"
                    >
                      Dikirim
                    </th>
                    <th scope="col" className="px-5 py-3">
                      <span className="sr-only">Aksi</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2D5C5]">
                  {data.feedback.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[#FBF6EE] transition-colors align-top"
                    >
                      <td className="px-5 py-4 min-w-[190px]">
                        <Link
                          href={`/admin/feedback/${item.id}`}
                          className="group block min-w-0"
                        >
                          <span className="block font-semibold text-[#241A16] truncate group-hover:text-[#2A7B6F]">
                            {item.user_name}
                          </span>
                          <span className="block text-xs text-[#6E5E56] truncate">
                            {item.user_email}
                          </span>
                        </Link>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <RatingStars rating={item.rating} />
                          <span className="text-xs font-semibold text-[#6E5E56] tabular-nums">
                            {item.rating}
                          </span>
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <FeedbackCategoryBadge category={item.category} />
                      </td>
                      <td className="px-5 py-4 max-w-[280px]">
                        <Link
                          href={`/admin/feedback/${item.id}`}
                          className="text-[#6E5E56] line-clamp-2 hover:text-[#241A16]"
                        >
                          {item.message}
                        </Link>
                      </td>
                      <td className="px-5 py-4">
                        <FeedbackStatusBadge status={item.status} />
                      </td>
                      <td className="px-5 py-4 text-xs text-[#6E5E56] whitespace-nowrap">
                        {formatTanggalWaktu(item.created_at)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/admin/feedback/${item.id}`}
                          aria-label={`Buka detail feedback dari ${item.user_name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2D5C5] text-[#6E5E56] hover:bg-[#F3E7D7] hover:text-[#241A16] transition-colors"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="lg:hidden divide-y divide-[#E2D5C5]">
              {data.feedback.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/admin/feedback/${item.id}`}
                    className="block px-4 py-4 active:bg-[#FBF6EE]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#241A16] truncate">
                          {item.user_name}
                        </p>
                        <p className="text-xs text-[#6E5E56] truncate">
                          {item.user_email}
                        </p>
                      </div>
                      <RatingStars rating={item.rating} />
                    </div>
                    <p className="text-sm text-[#6E5E56] mt-2 line-clamp-2">
                      {item.message}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <FeedbackCategoryBadge category={item.category} />
                      <FeedbackStatusBadge status={item.status} />
                      <span className="ml-auto text-[11px] text-[#6E5E56]">
                        {formatTanggalWaktu(item.created_at)}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="px-4 sm:px-5">
              <FeedbackPagination
                page={page}
                totalPages={totalPages}
                total={data.total}
                pageSize={PAGE_SIZE}
                search={search}
                category={category}
                rating={rating}
                status={status}
              />
            </div>
          </>
        )}
      </section>
    </div>
  );
}
