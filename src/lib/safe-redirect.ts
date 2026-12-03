// Sanitasi redirect internal agar hanya menerima rute internal yang aman.
// Menolak URL absolut, scheme, protocol-relative (`//host`, `/\host`),
// backslash, dan karakter kontrol. Selalu mengembalikan path root-relative
// (`/...`) atau `fallback`. Tidak mengubah perilaku UI; hanya memperketat keamanan.

const DUMMY_ORIGIN = "http://internal.invalid";
const CONTROL_CHARS = /[\x00-\x1F\x7F]/;

export function safeInternalRedirect(
  input: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (typeof input !== "string") return fallback;

  const value = input.trim();
  if (value.length === 0) return fallback;

  // Harus root-relative single-slash; tolak `//host`, `/\host`, scheme, relatif.
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.includes("\\")) return fallback;
  if (CONTROL_CHARS.test(value)) return fallback;

  try {
    const url = new URL(value, DUMMY_ORIGIN);
    // Pastikan tidak keluar dari origin internal (mis. `@host`, `//host`).
    if (url.origin !== DUMMY_ORIGIN) return fallback;
    const normalized = `${url.pathname}${url.search}${url.hash}`;
    if (!normalized.startsWith("/") || normalized.startsWith("//")) {
      return fallback;
    }
    return normalized;
  } catch {
    return fallback;
  }
}
