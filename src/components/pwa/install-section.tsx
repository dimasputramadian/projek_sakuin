"use client";

import { useState } from "react";
import { usePwa } from "@/components/pwa/pwa-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  Download,
  Info,
  PlusSquare,
  Share,
  Smartphone,
} from "lucide-react";

export function InstallSection() {
  const { isStandalone, isIOS, canInstall, promptInstall, swRegistered, swError } = usePwa();
  const [installStatus, setInstallStatus] = useState<string | null>(null);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [swErrorVisible, setSwErrorVisible] = useState(false);

  async function handleInstallClick() {
    setInstallStatus(null);
    if (canInstall) {
      const outcome = await promptInstall();
      if (outcome === "accepted") {
        setInstallStatus("Sakuin berhasil ditambahkan ke perangkatmu.");
      } else if (outcome === "dismissed") {
        setInstallStatus(
          "Instalasi dibatalkan. Kamu bisa menekan Instal Sakuin kapan saja."
        );
      }
      return;
    }

    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }

    setInstallStatus(
      "Jika prompt otomatis belum muncul, buka menu browser (⋮ atau ikon instal di bilah alamat) lalu pilih \"Instal Sakuin\" atau \"Tambahkan ke Layar Utama\"."
    );
  }

  // Show SW error if registration failed
  useEffect(() => {
    if (swError && !swErrorVisible) {
      setSwErrorVisible(true);
    }
  }, [swError, swErrorVisible]);

  return (
    <section className="rounded-xl border border-[#241A16]/25 bg-white p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-heading text-xl font-bold text-[#241A16]">
              Aplikasi & Instalasi (PWA)
            </h2>
            {isStandalone ? (
              <Badge variant="mint">Terinstal (Standalone)</Badge>
            ) : (
              <Badge variant="orange">Web App</Badge>
            )}
          </div>
          <p className="text-sm text-[#6E5E56]">
            Pasang Sakuin di layar utama HP atau desktop untuk akses cepat
            layaknya aplikasi native.
          </p>
        </div>

 {!isStandalone && (
          <Button
            type="button"
            variant="orange"
            onClick={handleInstallClick}
            className="shrink-0"
          >
            <Download className="h-4 w-4" />
            Instal Sakuin
          </Button>
        )}

        {isStandalone && (
          <div className="flex items-center gap-2.5 rounded-lg border border-[#2A7B6F]/35 bg-[#E3F3F0] px-3.5 py-2.5 text-xs sm:text-sm text-[#2A7B6F]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Kamu sedang menjalankan Sakuin dalam mode standalone.</span>
          </div>
        )}

        {swError && swErrorVisible && (
          <div className="flex items-start gap-2.5 rounded-lg border border-[#C94A38]/40 bg-[#FBE9E7] px-3.5 py-2.5 text-xs sm:text-sm text-[#C94A38]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#E99B35]" />
            <span>Gagal mendaftar Service Worker: {swError}. Coba refresh halaman.</span>
          </div>
        )}
      </div>

      {isStandalone && (
        <div className="pt-1 space-y-3">
 {!isIOS && (
            <button
              type="button"
              onClick={() => setShowIOSGuide((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#241A16] underline underline-offset-4 hover:text-[#6E5E56] cursor-pointer"
            >
              <Smartphone className="h-3.5 w-3.5" />
              {showIOSGuide
                ? "Sembunyikan panduan instalasi iOS"
                : "Lihat panduan instalasi untuk iOS (iPhone / iPad)"}
            </button>
          )}

          {iosGuideVisible && (
            <div className="rounded-xl border border-[#241A16]/20 bg-[#FAF2E8] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[#241A16]" />
                <h3 className="font-heading text-sm font-bold text-[#241A16]">
                  Panduan Instalasi di iOS (Safari)
                </h3>
              </div>
              <ol className="space-y-2 text-xs sm:text-sm text-[#241A16]/90">
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9ACEC8] border border-[#241A16] text-[11px] font-bold">
                    1
                  </span>
                  <span>
                    Pastikan kamu membuka <strong>sakuin.</strong> menggunakan
                    browser <strong>Safari</strong> di iPhone atau iPad.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9ACEC8] border border-[#241A16] text-[11px] font-bold">
                    2
                  </span>
                  <span className="inline-flex items-center gap-1 flex-wrap">
                    Ketuk ikon <Share className="inline h-3.5 w-3.5 mx-0.5" />{" "}
                    <strong>Bagikan (Share)</strong> pada bilah navigasi Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9ACEC8] border border-[#241A16] text-[11px] font-bold">
                    3
                  </span>
                  <span className="inline-flex items-center gap-1 flex-wrap">
                    Gulir ke bawah lalu pilih{" "}
                    <PlusSquare className="inline h-3.5 w-3.5 mx-0.5" />{" "}
                    <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9ACEC8] border border-[#241A16] text-[11px] font-bold">
                    4
                  </span>
                  <span>
                    Ketuk <strong>Tambah (Add)</strong> di pojok kanan atas
                    untuk menyelesaikan instalasi.
                  </span>
                </li>
              </ol>
            </div>
          )}
        </div>
      )}
    </section>
  );
}