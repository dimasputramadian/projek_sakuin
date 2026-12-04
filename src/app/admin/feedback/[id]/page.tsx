import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Clock3,
  Mail,
  MessageSquareText,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/require-admin";
import { fetchAdminFeedbackDetail } from "@/lib/admin/feedback-data";
import { formatTanggalWaktu } from "@/lib/format";
import { FeedbackAdminEditor } from "@/components/admin/feedback-admin-editor";
import {
  FeedbackCategoryBadge,
  FeedbackStatusBadge,
} from "@/components/feedback/feedback-badges";
import { RatingStars } from "@/components/feedback/rating-stars";

export const metadata: Metadata = {
  title: "Detail Feedback",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function AdminFeedbackDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin("/admin/feedback");

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

  const feedback = await fetchAdminFeedbackDetail(id);
  if (!feedback) {
    notFound();
  }

  const initial = (feedback.user_name || feedback.user_email || "?")
    .slice(0, 1)
    .toUpperCase();

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
        <Link
          href="/admin"
          className="text-[#6E5E56] hover:text-[#241A16] font-medium"
        >
          Ringkasan
        </Link>
        <ChevronRight className="h-3 w-3 text-[#9A8A81]" />
        <Link
          href="/admin/feedback"
          className="text-[#6E5E56] hover:text-[#241A16] font-medium"
        >
          Masukan
        </Link>
        <ChevronRight className="h-3 w-3 text-[#9A8A81]" />
        <span className="text-[#241A16] font-semibold truncate max-w-[12rem]">
          Detail
        </span>
      </nav>

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#241A16]/15">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
            Admin • Detail Masukan
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
            Detail feedback
          </h1>
          <p className="text-sm text-[#6E5E56] mt-1.5">
            Ditinjau terakhir {formatTanggalWaktu(feedback.updated_at)}
          </p>
        </div>

        <Link
          href="/admin/feedback"
          className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg border border-[#241A16] bg-white px-3 py-2 text-sm font-semibold text-[#241A16] hover:bg-[#F3E7D7] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Semua masukan
        </Link>
      </header>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <article className="rounded-xl border border-[#241A16] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <RatingStars rating={feedback.rating} size="md" />
              <span className="text-sm font-bold text-[#241A16] tabular-nums">
                {feedback.rating}/5
              </span>
              <FeedbackCategoryBadge category={feedback.category} />
              <FeedbackStatusBadge status={feedback.status} />
            </div>

            <p className="mt-5 text-base text-[#241A16] leading-relaxed whitespace-pre-wrap break-words">
              {feedback.message}
            </p>

            <div className="mt-5 pt-4 border-t border-[#E2D5C5] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#6E5E56]">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" />
                Dikirim {formatTanggalWaktu(feedback.created_at)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5" />
                Diperbarui {formatTanggalWaktu(feedback.updated_at)}
              </span>
            </div>
          </article>

          <div className="rounded-xl border border-[#E2D5C5] bg-[#FBF6EE] p-5">
            <div className="flex items-start gap-3">
              <span className="h-9 w-9 rounded-lg bg-[#E1F2F0] text-[#2A7B6F] border border-[#241A16]/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-heading text-base font-bold text-[#241A16]">
                  Catatan admin bersifat internal
                </h2>
                <p className="text-sm text-[#6E5E56] mt-1 leading-relaxed">
                  Catatan hanya terlihat oleh admin. Member tetap dapat melihat
                  status penanganan masukan mereka, tetapi tidak melihat catatan
                  internal tim.
                </p>
              </div>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-[#241A16]/20 bg-white p-5">
            <div className="flex items-center gap-3">
              <span className="h-12 w-12 rounded-full bg-[#9ACEC8] border border-[#241A16]/20 flex items-center justify-center text-lg font-extrabold shrink-0">
                {initial}
              </span>
              <div className="min-w-0">
                <p className="font-heading text-lg font-bold text-[#241A16] break-words">
                  {feedback.user_name}
                </p>
                <p className="text-xs text-[#6E5E56] break-all">
                  {feedback.user_email}
                </p>
              </div>
            </div>

            <dl className="mt-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <Mail className="h-4 w-4 text-[#6E5E56] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5E56]">
                    Email pengirim
                  </dt>
                  <dd className="text-sm text-[#241A16] break-all">
                    {feedback.user_email}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <UserRound className="h-4 w-4 text-[#6E5E56] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5E56]">
                    ID pengguna
                  </dt>
                  <dd className="font-mono text-[11px] text-[#241A16] break-all">
                    {feedback.user_id}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-[#241A16] bg-white p-5">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquareText className="h-4 w-4 text-[#6E5E56]" />
              <h2 className="font-heading text-lg font-bold text-[#241A16]">
                Tindak lanjut
              </h2>
            </div>
            <FeedbackAdminEditor
              feedbackId={feedback.id}
              initialStatus={feedback.status}
              initialNote={feedback.admin_note ?? ""}
            />
          </div>
        </aside>
      </section>
    </div>
  );
}
