import type { UserRole } from "@/types/database";

export function normalizeUserRole(value: unknown): UserRole {
  return value === "admin" ? "admin" : "member";
}

export function roleHomePath(role: UserRole): "/admin" | "/dashboard" {
  return role === "admin" ? "/admin" : "/dashboard";
}
