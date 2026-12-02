import type { Metadata } from "next";
import { SavingsManager } from "@/components/tabungan/savings-manager";

export const metadata: Metadata = {
  title: "Target Tabungan",
};

export default function TabunganPage() {
  return <SavingsManager />;
}
