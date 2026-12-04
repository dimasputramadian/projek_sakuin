import { createClient } from "@/lib/supabase/server";
import {
  isFeedbackCategory,
  isFeedbackStatus,
} from "@/lib/feedback";
import type {
  AdminFeedbackPage,
  AdminFeedbackStats,
  AdminFeedbackSummary,
  FeedbackCategory,
  FeedbackStatus,
} from "@/types/database";

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function toNullableText(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function toCategory(value: unknown): FeedbackCategory {
  return isFeedbackCategory(value) ? value : "other";
}

function toStatus(value: unknown): FeedbackStatus {
  return isFeedbackStatus(value) ? value : "pending";
}

function mapFeedback(row: unknown): AdminFeedbackSummary | null {
  if (!row || typeof row !== "object") return null;
  const value = row as Record<string, unknown>;
  const id = toText(value.id);
  const userId = toText(value.user_id);

  if (!id || !userId) return null;

  return {
    id,
    user_id: userId,
    user_name: toText(value.user_name) || "Tanpa Nama",
    user_email: toText(value.user_email),
    rating: Math.min(5, Math.max(1, toNumber(value.rating, 1))),
    category: toCategory(value.category),
    message: toText(value.message),
    status: toStatus(value.status),
    admin_note: toNullableText(value.admin_note),
    reviewed_at: toNullableText(value.reviewed_at),
    created_at: toText(value.created_at),
    updated_at: toText(value.updated_at),
  };
}

export async function fetchAdminFeedbackStats(): Promise<AdminFeedbackStats> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_feedback_stats");

  if (error) {
    throw new Error(`Gagal memuat statistik feedback: ${error.message}`);
  }

  const value =
    data && typeof data === "object"
      ? (data as Record<string, unknown>)
      : {};
  const ratingCounts =
    value.rating_counts && typeof value.rating_counts === "object"
      ? (value.rating_counts as Record<string, unknown>)
      : {};

  return {
    total: toNumber(value.total),
    average_rating: toNumber(value.average_rating),
    pending: toNumber(value.pending),
    reviewed: toNumber(value.reviewed),
    in_progress: toNumber(value.in_progress),
    resolved: toNumber(value.resolved),
    rating_counts: {
      "1": toNumber(ratingCounts["1"]),
      "2": toNumber(ratingCounts["2"]),
      "3": toNumber(ratingCounts["3"]),
      "4": toNumber(ratingCounts["4"]),
      "5": toNumber(ratingCounts["5"]),
    },
  };
}

export async function fetchAdminFeedback({
  search,
  category,
  rating,
  status,
  page,
  pageSize,
}: {
  search?: string;
  category?: FeedbackCategory | null;
  rating?: number | null;
  status?: FeedbackStatus | null;
  page: number;
  pageSize: number;
}): Promise<AdminFeedbackPage> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_feedback", {
    p_search: search?.trim() || null,
    p_category: category ?? null,
    p_rating: rating ?? null,
    p_status: status ?? null,
    p_page: page,
    p_page_size: pageSize,
  });

  if (error) {
    throw new Error(`Gagal memuat daftar feedback: ${error.message}`);
  }

  const value =
    data && typeof data === "object"
      ? (data as Record<string, unknown>)
      : {};
  const rawFeedback = Array.isArray(value.feedback) ? value.feedback : [];

  return {
    feedback: rawFeedback
      .map(mapFeedback)
      .filter((item): item is AdminFeedbackSummary => item !== null),
    total: toNumber(value.total),
    page: toNumber(value.page, page),
    page_size: toNumber(value.page_size, pageSize),
  };
}

export async function fetchAdminFeedbackDetail(
  feedbackId: string
): Promise<AdminFeedbackSummary | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_get_feedback", {
    p_id: feedbackId,
  });

  if (error) {
    throw new Error(`Gagal memuat detail feedback: ${error.message}`);
  }

  return mapFeedback(data);
}
