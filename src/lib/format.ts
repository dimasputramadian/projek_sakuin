export const TIMEZONE = "Asia/Jakarta";

export const BULAN_INDONESIA = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export const BULAN_SINGKAT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

/**
 * Format angka ke format mata uang Rupiah (Rp150.000).
 */
export function formatRupiah(amount: number, masked = false): string {
  if (masked) {
    return "Rp••••••••";
  }
  const isNegative = amount < 0;
  const absAmount = Math.abs(Math.round(amount));
  const formatted = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(absAmount);
  return isNegative ? `-${formatted}` : formatted;
}

/**
 * Format angka singkat untuk grafik (misal Rp1,5 jt / Rp250 rb).
 */
export function formatRupiahSingkat(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    return `${sign}Rp${(abs / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp${(abs / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp${Math.round(abs / 1_000)} rb`;
  }
  return `${sign}Rp${abs}`;
}

/**
 * Mendapatkan tanggal hari ini dalam format YYYY-MM-DD sesuai timezone Asia/Jakarta.
 */
export function getTodayJakarta(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  return `${year}-${month}-${day}`;
}

/**
 * Mendapatkan bulan (1-12) dan tahun saat ini di timezone Asia/Jakarta.
 */
export function getCurrentMonthYearJakarta(): { month: number; year: number } {
  const today = getTodayJakarta();
  const [yearStr, monthStr] = today.split("-");
  return {
    year: Number(yearStr),
    month: Number(monthStr),
  };
}

/**
 * Format tanggal YYYY-MM-DD atau ISO string ke format Indonesia (mis. "12 Okt 2026").
 */
export function formatTanggal(dateStr: string, withDay = false): string {
  if (!dateStr) return "-";
  const dateOnly = dateStr.slice(0, 10);
  const [y, m, d] = dateOnly.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: TIMEZONE,
    weekday: withDay ? "short" : undefined,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Format tanggal lengkap (mis. "Senin, 12 Oktober 2026").
 */
export function formatTanggalLengkap(dateStr: string): string {
  if (!dateStr) return "-";
  const dateOnly = dateStr.slice(0, 10);
  const [y, m, d] = dateOnly.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: TIMEZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * Format timestamp ISO ke tanggal + jam Indonesia.
 */
export function formatTanggalWaktu(value: string): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Mengembalikan rentang tanggal awal & akhir bulan (YYYY-MM-DD).
 */
export function getMonthDateRange(month: number, year: number): {
  startDate: string;
  endDate: string;
} {
  const mm = String(month).padStart(2, "0");
  const lastDay = new Date(year, month, 0).getDate();
  return {
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
}
