import type { Metadata } from "next";
import { FeedbackClient } from "@/components/feedback/feedback-client";

export const metadata: Metadata = {
  title: "Masukan",
};

export default function FeedbackPage() {
  return <FeedbackClient />;
}
