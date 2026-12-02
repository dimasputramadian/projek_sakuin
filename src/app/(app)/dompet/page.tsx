import type { Metadata } from "next";
import { WalletManager } from "@/components/dompet/wallet-manager";

export const metadata: Metadata = {
  title: "Dompet",
};

export default function DompetPage() {
  return <WalletManager />;
}
