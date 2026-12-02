import { Suspense } from "react";
import type { Metadata } from "next";
import { TransactionManager } from "@/components/transaksi/transaction-manager";

export const metadata: Metadata = {
  title: "Transaksi",
};

export default function TransaksiPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-[#6E5E56]">
          Memuat transaksi...
        </div>
      }
    >
      <TransactionManager />
    </Suspense>
  );
}
