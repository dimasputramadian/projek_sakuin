import type { Metadata } from "next";
import { BudgetManager } from "@/components/anggaran/budget-manager";

export const metadata: Metadata = {
  title: "Anggaran",
};

export default function AnggaranPage() {
  return <BudgetManager />;
}
