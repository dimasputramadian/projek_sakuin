"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import type { UserRole } from "@/types/database";

function buildHref(search: string, role: string): string {
  const params = new URLSearchParams();
  if (search.trim()) params.set("q", search.trim());
  if (role) params.set("role", role);
  const query = params.toString();
  return query ? `/admin/users?${query}` : "/admin/users";
}

export function AdminUserFilters({
  initialSearch,
  initialRole,
}: {
  initialSearch: string;
  initialRole: UserRole | "";
}) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [role, setRole] = useState<UserRole | "">(initialRole);

  function apply(nextSearch: string, nextRole: string) {
    router.push(buildHref(nextSearch, nextRole));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply(search, role);
  }

  function handleReset() {
    setSearch("");
    setRole("");
    router.push("/admin/users");
  }

  const hasFilter = initialSearch.length > 0 || initialRole.length > 0;

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
      role="search"
    >
      <div className="relative flex-1 min-w-0">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9A8A81]" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari nama atau email pengguna..."
          aria-label="Cari pengguna berdasarkan nama atau email"
          className="pl-9"
          maxLength={120}
        />
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="role-filter" className="sr-only">
          Filter role
        </label>
        <select
          id="role-filter"
          value={role}
          onChange={(event) => {
            const nextRole = event.target.value as UserRole | "";
            setRole(nextRole);
            apply(search, nextRole);
          }}
          className="h-10 rounded-lg border border-[#241A16]/25 bg-white px-3 text-sm text-[#241A16] focus:outline-none focus:border-[#241A16] focus:ring-1 focus:ring-[#241A16] cursor-pointer min-w-[132px]"
        >
          <option value="">Semua role</option>
          <option value="member">Member</option>
          <option value="admin">Admin</option>
        </select>

        <Button type="submit" variant="mint">
          <Search className="h-4 w-4" />
          Cari
        </Button>

        {hasFilter && (
          <Tooltip label="Reset pencarian dan filter">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleReset}
              aria-label="Reset pencarian dan filter"
            >
              <X className="h-4 w-4" />
            </Button>
          </Tooltip>
        )}
      </div>
    </form>
  );
}
