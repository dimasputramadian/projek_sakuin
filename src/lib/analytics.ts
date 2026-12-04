// Hanya halaman publik dan member. Halaman autentikasi, admin, API, dan path
// dinamis tidak pernah masuk whitelist ini.
export const ANALYTICS_ALLOWED_PATHS = [
  "/",
  "/offline",
  "/dashboard",
  "/transaksi",
  "/dompet",
  "/tabungan",
  "/anggaran",
  "/laporan",
  "/pengaturan",
  "/masukan",
] as const;

const ALLOWED_PATH_SET = new Set<string>(ANALYTICS_ALLOWED_PATHS);

export const ANALYTICS_PATH_LABELS: Record<string, string> = {
  "/": "Landing page",
  "/offline": "Halaman offline",
  "/dashboard": "Dashboard",
  "/transaksi": "Transaksi",
  "/dompet": "Dompet",
  "/tabungan": "Tabungan",
  "/anggaran": "Anggaran",
  "/laporan": "Laporan",
  "/pengaturan": "Pengaturan",
  "/masukan": "Masukan",
};

export function isAnalyticsPathAllowed(path: string): boolean {
  return ALLOWED_PATH_SET.has(path);
}

export function getAnalyticsPageLabel(path: string): string {
  return ANALYTICS_PATH_LABELS[path] ?? path;
}

// Identitas tamu dibuat dan disimpan oleh server dalam cookie httpOnly, sehingga
// tidak dapat diganti dari JavaScript/localStorage seperti UUID kiriman client.
export const ANALYTICS_VISITOR_COOKIE = "sakuin_visitor_id";
export const ANALYTICS_VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
export const ANALYTICS_LAST_EVENT_STORAGE_KEY = "sakuin_analytics_last_event";
export const ANALYTICS_DEDUPE_WINDOW_MS = 10_000;
