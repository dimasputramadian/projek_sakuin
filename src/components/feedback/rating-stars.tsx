"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function RatingStars({
  rating,
  className,
  size = "sm",
}: {
  rating: number;
  className?: string;
  size?: "sm" | "md";
}) {
  const starSize = size === "md" ? "h-5 w-5" : "h-3.5 w-3.5";

  return (
    <span
      className={cn("inline-flex items-center gap-0.5", className)}
      role="img"
      aria-label={`${rating} dari 5 bintang`}
    >
      {Array.from({ length: 5 }).map((_, index) => {
        const filled = index < rating;
        return (
          <Star
            key={index}
            aria-hidden="true"
            className={cn(
              starSize,
              filled
                ? "fill-[#E99B35] text-[#E99B35]"
                : "fill-transparent text-[#C9B8AA]"
            )}
          />
        );
      })}
    </span>
  );
}

export function RatingInput({
  value,
  onChange,
  disabled = false,
}: {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Rating masukan"
      className="flex flex-wrap items-center gap-1.5"
    >
      {Array.from({ length: 5 }).map((_, index) => {
        const rating = index + 1;
        const selected = rating <= value;

        return (
          <button
            key={rating}
            type="button"
            role="radio"
            aria-checked={value === rating}
            aria-label={`${rating} bintang`}
            disabled={disabled}
            onClick={() => onChange(rating)}
            className={cn(
              "h-10 w-10 inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer",
              selected
                ? "border-[#E99B35] bg-[#FCECD4] text-[#241A16]"
                : "border-[#E2D5C5] bg-white text-[#9A8A81] hover:border-[#E99B35]",
              "disabled:cursor-not-allowed disabled:opacity-50"
            )}
          >
            <Star
              aria-hidden="true"
              className={cn(
                "h-5 w-5",
                selected
                  ? "fill-[#E99B35] text-[#E99B35]"
                  : "fill-transparent"
              )}
            />
          </button>
        );
      })}
      <span className="ml-1 text-xs font-medium text-[#6E5E56] tabular-nums">
        {value > 0 ? `${value}/5` : "Pilih rating"}
      </span>
    </div>
  );
}
