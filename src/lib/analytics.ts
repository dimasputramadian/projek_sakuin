export const ANALYTICS_ALLOWED_PATHS = [
  "/",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/offline",
  "/dashboard",
  "/transaksi",
  "/dompet",
  "/tabungan",
  "/laporan",
  "/pengaturan",
  "/masukan",
] as const;

const ALLOWED_PATH_SET = new Set<string>(ANALYTICS_ALLOWED_PATHS);

export const ANALYTICS_PATH_LABELS: Record<string, string> = {
  "/": "Landing page",
  "/login": "Masuk",
  "/register": "Daftar",
  "/forgot-password": "Lupa kata sandi",
  "/reset-password": "Reset kata sandi",
  "/offline": "Halaman offline",
  "/dashboard": "Dashboard",
  "/transaksi": "Transaksi",
  "/dompet": "Dompet",
  "/tabungan": "Tabungan",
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

export const ANALYTICS_VISITOR_STORAGE_KEY = "sakuin_visitor_id";
export const ANALYTICS_LAST_EVENT_STORAGE_KEY = "sakuin_analytics_last_event";
export const ANALYTICS_DEDUPE_WINDOW_MS = 10_000;
