import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "sakuin. — Kenali uangmu. Atur hidupmu.",
    template: "%s | sakuin.",
  },
  description:
    "Aplikasi pencatat keuangan pribadi yang sederhana, jujur, dan hangat untuk mahasiswa serta anak muda Indonesia.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF2E8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${bricolage.variable} ${dmSans.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#FAF2E8] text-[#241A16] font-sans selection:bg-[#9ACEC8] selection:text-[#241A16]">
        {children}
      </body>
    </html>
  );
}
