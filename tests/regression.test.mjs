// Regression testing (node:test, tanpa dependency tambahan).
// Menjaga logika inti tidak berubah selama optimasi performa.
import test from "node:test";
import assert from "node:assert/strict";

import {
  getBudgetStatus,
  getBudgetPercent,
  getBudgetBarPercent,
  sumExpensesByCategory,
  getBudgetErrorMessage,
} from "../src/lib/budgets.ts";
import {
  formatRupiah,
  formatRupiahSingkat,
  getMonthDateRange,
  getCurrentMonthYearJakarta,
  formatTanggal,
  getTodayJakarta,
} from "../src/lib/format.ts";
import { safeInternalRedirect } from "../src/lib/safe-redirect.ts";
import { normalizeUserRole, roleHomePath } from "../src/lib/auth/role.ts";
import {
  isAnalyticsPathAllowed,
  getAnalyticsPageLabel,
} from "../src/lib/analytics.ts";
import {
  isFeedbackCategory,
  isFeedbackStatus,
  FEEDBACK_CATEGORY_LABELS,
} from "../src/lib/feedback.ts";
import {
  isInvalidRefreshTokenError,
  isSupabaseSessionCookieName,
} from "../src/lib/supabase/auth-cookies.ts";
import { fetchAllPages } from "../src/lib/supabase/fetch-all-pages.ts";

test("budgets: status anggaran berbasis nilai aktual", () => {
  assert.equal(getBudgetStatus(0, 100), "safe");
  assert.equal(getBudgetStatus(79, 100), "safe");
  assert.equal(getBudgetStatus(80, 100), "warning");
  assert.equal(getBudgetStatus(99, 100), "warning");
  assert.equal(getBudgetStatus(100, 100), "full");
  assert.equal(getBudgetStatus(101, 100), "over");
  assert.equal(getBudgetStatus(10, 0), "over");
});

test("budgets: persentase & bar clamp", () => {
  assert.equal(getBudgetPercent(50, 100), 50);
  assert.equal(getBudgetPercent(1, 3), 33); // floor sebelum limit
  assert.equal(getBudgetPercent(100, 100), 100);
  assert.equal(getBudgetPercent(150, 100), 150);
  assert.equal(getBudgetPercent(10, 0), 0);
  assert.equal(getBudgetBarPercent(150, 100), 100);
  assert.equal(getBudgetBarPercent(-5, 100), 0);
});

test("budgets: sumExpensesByCategory hanya expense", () => {
  const map = sumExpensesByCategory([
    { type: "expense", amount: 100, category_id: "a" },
    { type: "expense", amount: 50, category_id: "a" },
    { type: "income", amount: 999, category_id: "a" },
    { type: "transfer", amount: 999, category_id: "a" },
    { type: "expense", amount: 20, category_id: null },
  ]);
  assert.equal(map.get("a"), 150);
  assert.equal(map.get(null), 20);
  assert.equal(map.size, 2);
});

test("budgets: error message aman (tidak bocorkan detail DB mentah)", () => {
  assert.match(getBudgetErrorMessage({ code: "23505" }, "x"), /sudah memiliki anggaran/);
  assert.match(getBudgetErrorMessage({ code: "42501" }, "x"), /tidak memiliki akses/);
  assert.equal(getBudgetErrorMessage(null, "fallback"), "fallback");
});

test("format: Rupiah & singkat", () => {
  assert.match(formatRupiah(1500), /1\.500/);
  assert.equal(typeof formatRupiahSingkat(1_000_000), "string");
});

test("format: rentang bulan & tanggal Jakarta", () => {
  const { startDate, endDate } = getMonthDateRange(2, 2026);
  assert.equal(startDate, "2026-02-01");
  assert.equal(endDate, "2026-02-28");
  const leap = getMonthDateRange(2, 2028);
  assert.equal(leap.endDate, "2028-02-29");
  assert.match(getTodayJakarta(), /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(getCurrentMonthYearJakarta().month >= 1);
  assert.equal(typeof formatTanggal("2026-02-01"), "string");
});

test("safe-redirect: hanya path internal, tolak open-redirect", () => {
  assert.equal(safeInternalRedirect("/dashboard"), "/dashboard");
  assert.equal(safeInternalRedirect("/transaksi?x=1"), "/transaksi?x=1");
  assert.equal(safeInternalRedirect("//evil.com"), "/dashboard");
  assert.equal(safeInternalRedirect("/\\evil.com"), "/dashboard");
  assert.equal(safeInternalRedirect("https://evil.com"), "/dashboard");
  assert.equal(safeInternalRedirect("http://evil.com", "/login"), "/login");
  assert.equal(safeInternalRedirect("javascript:alert(1)"), "/dashboard");
  assert.equal(safeInternalRedirect("/a\\b"), "/dashboard");
  assert.equal(safeInternalRedirect("dashboard"), "/dashboard");
  assert.equal(safeInternalRedirect(null), "/dashboard");
  assert.equal(safeInternalRedirect("   "), "/dashboard");
});

test("auth role: normalize & home", () => {
  assert.equal(normalizeUserRole("admin"), "admin");
  assert.equal(normalizeUserRole("member"), "member");
  assert.equal(normalizeUserRole("x"), "member");
  assert.equal(normalizeUserRole(null), "member");
  assert.equal(roleHomePath("admin"), "/admin");
  assert.equal(roleHomePath("member"), "/dashboard");
});

test("analytics: whitelist path & label", () => {
  assert.equal(isAnalyticsPathAllowed("/dashboard"), true);
  assert.equal(isAnalyticsPathAllowed("/admin"), false);
  assert.equal(isAnalyticsPathAllowed("/login"), false);
  assert.equal(isAnalyticsPathAllowed("/api/analytics/track"), false);
  assert.equal(isAnalyticsPathAllowed("/transaksi?x=1"), false);
  assert.equal(getAnalyticsPageLabel("/dashboard"), "Dashboard");
  assert.equal(getAnalyticsPageLabel("/unknown"), "/unknown");
});

test("feedback: kategori & status", () => {
  assert.equal(isFeedbackCategory("bug_report"), true);
  assert.equal(isFeedbackCategory("nope"), false);
  assert.equal(isFeedbackStatus("resolved"), true);
  assert.equal(isFeedbackStatus("nope"), false);
  assert.equal(FEEDBACK_CATEGORY_LABELS.other, "Lainnya");
});

test("auth cookies: hanya cookie sesi Supabase (termasuk chunk)", () => {
  assert.equal(isSupabaseSessionCookieName("sb-abcdefgh-auth-token"), true);
  assert.equal(isSupabaseSessionCookieName("sb-abcdefgh-auth-token.0"), true);
  assert.equal(
    isSupabaseSessionCookieName("sb-abcdefgh-auth-token-code-verifier"),
    false
  );
  assert.equal(isSupabaseSessionCookieName("sakuin_visitor_id"), false);
});

test("auth cookies: deteksi refresh token mati, bukan error sesaat", () => {
  assert.equal(
    isInvalidRefreshTokenError({ code: "refresh_token_not_found" }),
    true
  );
  assert.equal(
    isInvalidRefreshTokenError({
      code: "invalid_refresh_token",
      message: "Invalid Refresh Token",
    }),
    true
  );
  assert.equal(
    isInvalidRefreshTokenError({
      message: "Invalid Refresh Token: Refresh Token Not Found",
    }),
    true
  );
  assert.equal(
    isInvalidRefreshTokenError({ code: "bad_jwt", message: "invalid JWT" }),
    true
  );
  // Bentuk respons Supabase untuk refresh token rusak/tidak dikenal.
  assert.equal(
    isInvalidRefreshTokenError({
      code: "validation_failed",
      status: 400,
      message: "Refresh token is not valid",
    }),
    true
  );
  // Jaringan/rate limit/5xx tidak boleh menghapus sesi yang sah.
  assert.equal(isInvalidRefreshTokenError(new TypeError("fetch failed")), false);
  assert.equal(
    isInvalidRefreshTokenError({ code: "over_request_rate_limit", status: 429 }),
    false
  );
  assert.equal(
    isInvalidRefreshTokenError({ status: 500, message: "Internal Server Error" }),
    false
  );
  assert.equal(isInvalidRefreshTokenError(null), false);
});

test("fetchAllPages: pagination lengkap & berhenti di halaman kosong", async () => {
  const data = Array.from({ length: 2500 }, (_, i) => i);
  const calls = [];
  const rows = await fetchAllPages((from, to) => {
    calls.push([from, to]);
    return Promise.resolve({ data: data.slice(from, to + 1), error: null });
  }, 1000);
  assert.equal(rows.length, 2500);
  assert.deepEqual(rows, data);
  // berhenti saat halaman kosong, bukan mengasumsikan panjang
  assert.ok(calls.length >= 3);
});

test("fetchAllPages: melempar error", async () => {
  await assert.rejects(
    fetchAllPages(() => Promise.resolve({ data: null, error: new Error("boom") }))
  );
});
