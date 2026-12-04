import { createClient } from "@/lib/supabase/server";
import type {
  AdminDashboardStats,
  AdminUserSummary,
  AdminUsersPage,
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

function mapAdminUser(row: unknown): AdminUserSummary | null {
  if (!row || typeof row !== "object") return null;
  const value = row as Record<string, unknown>;

  return {
    user_id: toText(value.user_id),
    email: toText(value.email),
    full_name: toText(value.full_name) || "Tanpa Nama",
    avatar_url: typeof value.avatar_url === "string" ? value.avatar_url : null,
    role: toRole(value.role),
    registered_at: toText(value.registered_at),
  };
}

export async function fetchAdminDashboardStats(): Promise<AdminDashboardStats> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_dashboard_stats");

  if (error) {
    throw new Error(
      `Gagal memuat statistik admin: ${error.message}`
    );
  }

  const value =
    data && typeof data === "object"
      ? (data as Record<string, unknown>)
      : {};
  const rawGrowth = Array.isArray(value.growth) ? value.growth : [];

  return {
    total_users: toNumber(value.total_users),
    admin_count: toNumber(value.admin_count),
    member_count: toNumber(value.member_count),
    today_users: toNumber(value.today_users),
    month_users: toNumber(value.month_users),
    growth: rawGrowth.map((item) => {
      const row =
        item && typeof item === "object"
          ? (item as Record<string, unknown>)
          : {};
      return {
        month: toText(row.month),
        new_users: toNumber(row.new_users),
        total_users: toNumber(row.total_users),
      };
    }),
  };
}

export async function fetchAdminUsers({
  search,
  role,
  page,
  pageSize,
}: {
  search?: string;
  role?: UserRole | null;
  page: number;
  pageSize: number;
}): Promise<AdminUsersPage> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_users", {
    p_search: search?.trim() || null,
    p_role: role ?? null,
    p_page: page,
    p_page_size: pageSize,
  });

  if (error) {
    throw new Error(`Gagal memuat daftar pengguna: ${error.message}`);
  }

  const value =
    data && typeof data === "object"
      ? (data as Record<string, unknown>)
      : {};
  const rawUsers = Array.isArray(value.users) ? value.users : [];

  return {
    users: rawUsers
      .map(mapAdminUser)
      .filter((user): user is AdminUserSummary => user !== null),
    total: toNumber(value.total),
    page: toNumber(value.page, page),
    page_size: toNumber(value.page_size, pageSize),
  };
}

export async function fetchAdminUser(
  userId: string
): Promise<AdminUserSummary | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_get_user", {
    p_user_id: userId,
  });

  if (error) {
    throw new Error(`Gagal memuat profil pengguna: ${error.message}`);
  }

  return mapAdminUser(data);
}
