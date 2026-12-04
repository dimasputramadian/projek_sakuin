"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  History,
  Inbox,
  Loader2,
  MessageSquareText,
  Send,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  FEEDBACK_CATEGORY_OPTIONS,
  isFeedbackCategory,
} from "@/lib/feedback";
import { formatTanggalWaktu } from "@/lib/format";
import { FeedbackCategoryBadge, FeedbackStatusBadge } from "@/components/feedback/feedback-badges";
import { RatingInput, RatingStars } from "@/components/feedback/rating-stars";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  FeedbackCategory,
  FeedbackRecord,
} from "@/types/database";

const MAX_MESSAGE_LENGTH = 1000;

export function FeedbackClient() {
  const [rating, setRating] = useState(0);
  const [category, setCategory] =
    useState<FeedbackCategory>("feature_request");
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<FeedbackRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      const supabase = createClient();
      const { data, error: loadError } = await supabase
        .from("feedback")
        .select(
          "id, user_id, rating, category, message, status, created_at, updated_at"
        )
        .order("created_at", { ascending: false });

      if (loadError) throw loadError;

      const rows = Array.isArray(data) ? data : [];
      setHistory(
        rows
          .filter((row) => row && typeof row === "object")
          .map((row) => row as FeedbackRecord)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat riwayat masukan."
      );
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    async function run() {
      await loadHistory();
    }
    void run();
  }, [loadHistory]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmed = message.trim();

    if (rating < 1 || rating > 5) {
      setError("Pilih rating 1 sampai 5 bintang.");
      return;
    }

    if (!isFeedbackCategory(category)) {
      setError("Pilih kategori masukan yang valid.");
      return;
    }

    if (trimmed.length < 1) {
      setError("Tulis masukan terlebih dahulu.");
      return;
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setError(`Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`);
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error: submitError } = await supabase.rpc("submit_feedback", {
        p_rating: rating,
        p_category: category,
        p_message: trimmed,
      });

      if (submitError) throw submitError;

      setRating(0);
      setCategory("feature_request");
      setMessage("");
      setSuccess("Masukanmu berhasil dikirim. Terima kasih sudah membantu Sakuin!");
      await loadHistory();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengirim masukan. Coba lagi."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <header className="pb-6 border-b border-[#241A16]/15">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5E56]">
          Bantuan & Pengembangan
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#241A16] mt-1">
          Masukan
        </h1>
        <p className="text-sm text-[#6E5E56] mt-1.5 max-w-2xl">
          Ceritakan ide fitur, laporkan bug, atau beri masukan tampilan. Setiap
          masukan dibaca langsung oleh tim Sakuin.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#C94A38]/40 bg-[#FBE9E7] px-3 py-2.5 text-sm text-[#C94A38]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-[#2A7B6F]/40 bg-[#E3F3F0] px-3 py-2.5 text-sm text-[#2A7B6F]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-xl border border-[#241A16] bg-white p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="h-10 w-10 rounded-lg bg-[#FCECD4] border border-[#241A16]/15 flex items-center justify-center shrink-0">
              <MessageSquareText className="h-5 w-5 text-[#241A16]" />
            </span>
            <div>
              <h2 className="font-heading text-xl font-bold text-[#241A16]">
                Kirim masukan
              </h2>
              <p className="text-xs text-[#6E5E56] mt-0.5">
                Rating, kategori, dan pesan membantu kami memprioritaskan
                perbaikan.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-[#241A16]">
                Rating
              </legend>
              <RatingInput
                value={rating}
                onChange={setRating}
                disabled={submitting}
              />
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor="feedback-category">Kategori</Label>
              <Select
                value={category}
                onValueChange={(value) => {
                  if (isFeedbackCategory(value)) setCategory(value);
                }}
                disabled={submitting}
              >
                <SelectTrigger id="feedback-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FEEDBACK_CATEGORY_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-[#6E5E56]">
                {
                  FEEDBACK_CATEGORY_OPTIONS.find(
                    (option) => option.value === category
                  )?.hint
                }
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="feedback-message">Pesan</Label>
                <span
                  className={`text-[11px] tabular-nums ${
                    message.length > MAX_MESSAGE_LENGTH
                      ? "text-[#C94A38]"
                      : "text-[#6E5E56]"
                  }`}
                >
                  {message.length}/{MAX_MESSAGE_LENGTH}
                </span>
              </div>
              <Textarea
                id="feedback-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Tulis detail masukanmu di sini..."
                maxLength={MAX_MESSAGE_LENGTH}
                rows={6}
                required
                disabled={submitting}
              />
              <p className="text-[11px] text-[#6E5E56]">
                Jangan sertakan password, nominal saldo, atau data pribadi
                sensitif.
              </p>
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengirim...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Kirim Masukan
                </>
              )}
            </Button>
          </form>
        </section>

        <section className="lg:col-span-7 rounded-xl border border-[#241A16]/15 bg-white overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[#E2D5C5]">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#6E5E56]" />
              <h2 className="font-heading text-lg font-bold text-[#241A16]">
                Riwayat masukanmu
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#6E5E56] tabular-nums">
              {history.length} masukan
            </span>
          </div>

          {loadingHistory ? (
            <div className="p-5 sm:p-6 space-y-3" aria-busy="true">
              <span className="sr-only">Memuat riwayat masukan...</span>
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="h-28 rounded-lg bg-[#F3E7D7] animate-pulse"
                />
              ))}
            </div>
          ) : history.length === 0 ? (
            <div className="py-16 px-6 text-center space-y-3">
              <Inbox className="h-8 w-8 text-[#9A8A81] mx-auto" />
              <div>
                <p className="font-heading text-lg font-bold text-[#241A16]">
                  Belum ada masukan.
                </p>
                <p className="text-sm text-[#6E5E56] mt-1">
                  Masukan yang kamu kirim akan muncul di sini beserta status
                  penanganannya.
                </p>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2D5C5]">
              {history.map((item) => (
                <li key={item.id} className="p-5 sm:p-6 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <RatingStars rating={item.rating} />
                    <FeedbackCategoryBadge category={item.category} />
                    <FeedbackStatusBadge status={item.status} />
                    <span className="ml-auto text-[11px] text-[#6E5E56]">
                      {formatTanggalWaktu(item.created_at)}
                    </span>
                  </div>
                  <p className="text-sm text-[#241A16] leading-relaxed whitespace-pre-wrap break-words">
                    {item.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
