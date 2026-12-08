"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import {
  FEEDBACK_CATEGORY_OPTIONS,
  FEEDBACK_STATUS_OPTIONS,
} from "@/lib/feedback";
import type { FeedbackCategory, FeedbackStatus } from "@/types/database";

function buildHref(filters: {
  search: string;
  category: string;
  rating: string;
  status: string;
}): string {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set("q", filters.search.trim());
  if (filters.category) params.set("category", filters.category);
  if (filters.rating) params.set("rating", filters.rating);
  if (filters.status) params.set("status", filters.status);

  const query = params.toString();
  return query ? `/admin/feedback?${query}` : "/admin/feedback";
}

export function FeedbackFilters({
  initialSearch,
  initialCategory,
  initialRating,
  initialStatus,
}: {
  initialSearch: string;
  initialCategory: FeedbackCategory | "";
  initialRating: string;
  initialStatus: FeedbackStatus | "";
}) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState<FeedbackCategory | "">(
    initialCategory
  );
  const [rating, setRating] = useState(initialRating);
  const [status, setStatus] = useState<FeedbackStatus | "">(initialStatus);

  function apply(next: {
    search: string;
    category: string;
    rating: string;
    status: string;
  }) {
    router.push(buildHref(next));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply({ search, category, rating, status });
  }

  function handleReset() {
    setSearch("");
    setCategory("");
    setRating("");
    setStatus("");
    router.push("/admin/feedback");
  }

  const hasFilter =
    initialSearch.length > 0 ||
    initialCategory.length > 0 ||
    initialRating.length > 0 ||
    initialStatus.length > 0;

  const selectClass =
    "h-10 rounded-lg border border-[#241A16]/25 bg-white px-3 text-sm text-[#241A16] focus:outline-none focus:border-[#241A16] focus:ring-1 focus:ring-[#241A16] cursor-pointer";

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className="flex flex-col gap-2.5 lg:flex-row lg:items-center"
    >
      <div className="relative flex-1 min-w-0">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9A8A81]" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari pesan, nama, atau email pengguna..."
          aria-label="Cari feedback"
          className="pl-9"
          maxLength={120}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="feedback-category-filter" className="sr-only">
          Filter kategori
        </label>
        <select
          id="feedback-category-filter"
          value={category}
          onChange={(event) => {
            const next = event.target.value as FeedbackCategory | "";
            setCategory(next);
            apply({ search, category: next, rating, status });
          }}
          className={`${selectClass} min-w-[136px]`}
        >
          <option value="">Semua kategori</option>
          {FEEDBACK_CATEGORY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <label htmlFor="feedback-rating-filter" className="sr-only">
          Filter rating
        </label>
        <select
          id="feedback-rating-filter"
          value={rating}
          onChange={(event) => {
            const next = event.target.value;
            setRating(next);
            apply({ search, category, rating: next, status });
          }}
          className={`${selectClass} min-w-[110px]`}
        >
          <option value="">Semua rating</option>
          <option value="5">5 bintang</option>
          <option value="4">4 bintang</option>
          <option value="3">3 bintang</option>
          <option value="2">2 bintang</option>
          <option value="1">1 bintang</option>
        </select>

        <label htmlFor="feedback-status-filter" className="sr-only">
          Filter status
        </label>
        <select
          id="feedback-status-filter"
          value={status}
          onChange={(event) => {
            const next = event.target.value as FeedbackStatus | "";
            setStatus(next);
            apply({ search, category, rating, status: next });
          }}
          className={`${selectClass} min-w-[120px]`}
        >
          <option value="">Semua status</option>
          {FEEDBACK_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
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
