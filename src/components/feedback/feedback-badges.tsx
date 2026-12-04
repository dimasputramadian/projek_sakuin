import { Badge } from "@/components/ui/badge";
import {
  FEEDBACK_CATEGORY_LABELS,
  FEEDBACK_STATUS_LABELS,
} from "@/lib/feedback";
import type { FeedbackCategory, FeedbackStatus } from "@/types/database";

const STATUS_VARIANTS: Record<
  FeedbackStatus,
  "default" | "mint" | "orange" | "success"
> = {
  pending: "orange",
  reviewed: "default",
  in_progress: "mint",
  resolved: "success",
};

export function FeedbackStatusBadge({
  status,
}: {
  status: FeedbackStatus;
}) {
  return (
    <Badge variant={STATUS_VARIANTS[status]}>
      {FEEDBACK_STATUS_LABELS[status]}
    </Badge>
  );
}

export function FeedbackCategoryBadge({
  category,
}: {
  category: FeedbackCategory;
}) {
  return (
    <Badge variant="default">{FEEDBACK_CATEGORY_LABELS[category]}</Badge>
  );
}
