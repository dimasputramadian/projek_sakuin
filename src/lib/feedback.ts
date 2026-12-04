import type { FeedbackCategory, FeedbackStatus } from "@/types/database";

export const FEEDBACK_CATEGORY_OPTIONS: {
  value: FeedbackCategory;
  label: string;
  hint: string;
}[] = [
  {
    value: "feature_request",
    label: "Saran Fitur",
    hint: "Ide fitur atau peningkatan yang kamu butuhkan.",
  },
  {
    value: "bug_report",
    label: "Laporan Bug",
    hint: "Ada yang tidak berjalan sesuai harapan?",
  },
  {
    value: "ui_ux",
    label: "UI/UX",
    hint: "Masukan tampilan, navigasi, atau kenyamanan pakai.",
  },
  {
    value: "other",
    label: "Lainnya",
    hint: "Hal lain yang ingin kamu sampaikan.",
  },
];

export const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  feature_request: "Saran Fitur",
  bug_report: "Laporan Bug",
  ui_ux: "UI/UX",
  other: "Lainnya",
};

export const FEEDBACK_STATUS_LABELS: Record<FeedbackStatus, string> = {
  pending: "Pending",
  reviewed: "Reviewed",
  in_progress: "In Progress",
  resolved: "Resolved",
};

export const FEEDBACK_STATUS_OPTIONS: {
  value: FeedbackStatus;
  label: string;
}[] = [
  { value: "pending", label: "Pending" },
  { value: "reviewed", label: "Reviewed" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
];

export function isFeedbackCategory(value: unknown): value is FeedbackCategory {
  return (
    value === "feature_request" ||
    value === "bug_report" ||
    value === "ui_ux" ||
    value === "other"
  );
}

export function isFeedbackStatus(value: unknown): value is FeedbackStatus {
  return (
    value === "pending" ||
    value === "reviewed" ||
    value === "in_progress" ||
    value === "resolved"
  );
}
