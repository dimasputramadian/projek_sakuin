import type { Metadata } from "next";
import { SettingsClient } from "@/components/pengaturan/settings-client";

export const metadata: Metadata = {
  title: "Pengaturan",
};

export default function PengaturanPage() {
  return <SettingsClient />;
}
