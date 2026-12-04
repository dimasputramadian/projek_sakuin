import { TIMEZONE } from "@/lib/format";
import type { UserRole } from "@/types/database";

export function formatAdminDate(value: string): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatAdminDateTime(value: string): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: TIMEZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatAdminNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  member: "Member",
};
