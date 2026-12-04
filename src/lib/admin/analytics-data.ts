import { createClient } from "@/lib/supabase/server";
import type {
  AdminAnalyticsData,
  AnalyticsActiveUser,
  AnalyticsDailyPoint,
  AnalyticsMonthlyPoint,
  AnalyticsPopularPage,
  UserRole,
} from "@/types/database";

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function toRole(value: unknown): UserRole {
  return value === "admin" ? "admin" : "member";
}

function toDailyPoint(value: unknown): AnalyticsDailyPoint | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const date = toText(row.date);
  if (!date) return null;

  return {
    date,
    page_views: toNumber(row.page_views),
    unique_visitors: toNumber(row.unique_visitors),
    active_users: toNumber(row.active_users),
  };
}

function toMonthlyPoint(value: unknown): AnalyticsMonthlyPoint | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const month = toText(row.month);
  if (!month) return null;

  return {
    month,
    page_views: toNumber(row.page_views),
    unique_visitors: toNumber(row.unique_visitors),
  };
}

function toPopularPage(value: unknown): AnalyticsPopularPage | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const path = toText(row.path);
  if (!path) return null;

  return {
    path,
    page_views: toNumber(row.page_views),
    unique_visitors: toNumber(row.unique_visitors),
  };
}

function toActiveUser(value: unknown): AnalyticsActiveUser | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const userId = toText(row.user_id);
  if (!userId) return null;

  return {
    user_id: userId,
    full_name: toText(row.full_name) || "Tanpa Nama",
    email: toText(row.email),
    role: toRole(row.role),
    last_active_at: toText(row.last_active_at),
    page_views: toNumber(row.page_views),
  };
}

function mapRows<T>(
  value: unknown,
  mapper: (row: unknown) => T | null
): T[] {
  const rows = Array.isArray(value) ? value : [];
  return rows.map(mapper).filter((row): row is T => row !== null);
}

export async function fetchAdminAnalytics(
  periodDays: number
): Promise<AdminAnalyticsData> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_analytics_overview", {
    p_days: periodDays,
  });

  if (error) {
    throw new Error(`Gagal memuat analytics: ${error.message}`);
  }

  const value =
    data && typeof data === "object"
      ? (data as Record<string, unknown>)
      : {};

  return {
    period_days: toNumber(value.period_days, periodDays),
    total_page_views: toNumber(value.total_page_views),
    period_page_views: toNumber(value.period_page_views),
    unique_visitors: toNumber(value.unique_visitors),
    active_users: toNumber(value.active_users),
    guest_page_views: toNumber(value.guest_page_views),
    authenticated_page_views: toNumber(value.authenticated_page_views),
    unique_guests: toNumber(value.unique_guests),
    unique_authenticated: toNumber(value.unique_authenticated),
    daily: mapRows(value.daily, toDailyPoint),
    monthly: mapRows(value.monthly, toMonthlyPoint),
    popular_pages: mapRows(value.popular_pages, toPopularPage),
    active_registered_users: mapRows(
      value.active_registered_users,
      toActiveUser
    ),
  };
}
