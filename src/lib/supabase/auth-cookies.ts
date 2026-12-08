// Utilitas bersama untuk mengenali cookie sesi Supabase Auth dan error
// "refresh token tidak valid". Modul ini sengaja tidak mengimpor API Next.js
// agar aman dipakai di proxy, route handler, maupun unit test.

// Cookie sesi Supabase Auth bernama `sb-<project-ref>-auth-token` dan bisa
// terpecah menjadi chunk `.0`, `.1`, dst. Cookie lain seperti
// `sb-<project-ref>-auth-token-code-verifier` (alur PKCE) BUKAN sesi aktif,
// sehingga tidak boleh ikut dihapus sebagai sesi.
export const SUPABASE_SESSION_COOKIE_PATTERN =
  /^sb-.+-auth-token(?:\.\d+)?$/;

export function isSupabaseSessionCookieName(name: string): boolean {
  return SUPABASE_SESSION_COOKIE_PATTERN.test(name);
}

// Kode error Supabase Auth yang berarti sesi benar-benar tidak dapat dipakai
// lagi (bukan gangguan jaringan sesaat). Sengaja tidak memasukkan
// `refresh_token_already_used`: kasus itu bisa berasal dari refresh paralel
// antar-tab dan access token yang masih berlaku tidak boleh dipaksa logout.
const INVALID_SESSION_ERROR_CODES = new Set([
  "refresh_token_not_found",
  "invalid_refresh_token",
  "session_not_found",
  "bad_jwt",
  "user_not_found",
]);

const INVALID_SESSION_MESSAGE_PATTERN =
  /session not found|invalid jwt|refresh_token_not_found/i;
const REFRESH_TOKEN_HINT = /refresh token/i;
const INVALID_TOKEN_HINT = /invalid|not valid|not found|expired|revoked/i;

function readMessage(error: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const key of ["message", "error_description", "name"] as const) {
    const value = error[key];
    if (typeof value === "string") parts.push(value);
  }
  return parts.join(" ");
}

/**
 * True hanya untuk error autentikasi yang menandakan sesi/refresh token mati.
 * Error jaringan (mis. `fetch failed`), rate limit, atau error server 5xx
 * tidak termasuk agar cookie sesi yang masih sah tidak terhapus.
 */
export function isInvalidRefreshTokenError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  const candidate = error as Record<string, unknown>;
  const code =
    typeof candidate.code === "string" ? candidate.code.toLowerCase() : "";

  if (code && INVALID_SESSION_ERROR_CODES.has(code)) {
    return true;
  }

  // Beberapa respons GoTrue membungkus kode di properti lain.
  for (const key of ["error", "error_code"] as const) {
    const value = candidate[key];
    if (
      typeof value === "string" &&
      INVALID_SESSION_ERROR_CODES.has(value.toLowerCase())
    ) {
      return true;
    }
  }

  const message = readMessage(candidate);
  if (INVALID_SESSION_MESSAGE_PATTERN.test(message)) {
    return true;
  }

  // Supabase dapat mengembalikan kode generik `validation_failed` dengan pesan
  // "Refresh token is not valid" untuk refresh token yang rusak/tidak dikenal.
  return (
    REFRESH_TOKEN_HINT.test(message) && INVALID_TOKEN_HINT.test(message)
  );
}
