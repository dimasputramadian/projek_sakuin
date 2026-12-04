import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/transaksi",
  "/dompet",
  "/tabungan",
  "/anggaran",
  "/laporan",
  "/masukan",
  "/pengaturan",
  "/admin",
];

const AUTH_ROUTES = ["/login", "/register", "/forgot-password"];

// Cookie sesi Supabase Auth bernama `sb-<project-ref>-auth-token` dan bisa
// terpecah menjadi chunk `.0`, `.1`, dst. Cookie lain seperti
// `sb-<project-ref>-auth-token-code-verifier` (alur PKCE) BUKAN indikator
// adanya sesi aktif.
const SUPABASE_SESSION_COOKIE_PATTERN = /^sb-.+-auth-token(?:\.\d+)?$/;

export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return NextResponse.next({ request });
  }

  const pathname = request.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));
  const isAdminRoute =
    pathname === "/admin" || pathname.startsWith("/admin/");

  const hasSessionCookie = request.cookies
    .getAll()
    .some(
      (cookie) =>
        SUPABASE_SESSION_COOKIE_PATTERN.test(cookie.name) &&
        cookie.value.length > 0
    );

  // Permintaan anonim (tanpa cookie sesi Supabase):
  // - tidak ada sesi yang perlu diverifikasi atau di-refresh;
  // - pengguna pasti belum terautentikasi;
  // sehingga tidak perlu membuat klien Supabase atau memanggil Supabase sama sekali.
  // Keamanan tidak dikurangi: rute terproteksi tetap menolak akses tanpa sesi,
  // dan pemeriksaan otorisasi sesungguhnya tetap di sisi server/Supabase RLS.
  if (!hasSessionCookie) {
    if (isProtected) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      redirectUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(redirectUrl);
    }

    return NextResponse.next({ request });
  }

  // Optimasi request Supabase & session refresh yang tidak diperlukan:
  // halaman publik tidak memakai hasil `getUser()` sama sekali, jadi tidak
  // memerlukan verifikasi sesi server-side maupun refresh cookie di sini.
  // Sesi tetap diverifikasi + di-refresh (single-use refresh token) pada rute
  // terproteksi & halaman auth, dan sisi klien supabase-js me-refresh token
  // otomatis. Keamanan tidak dikurangi karena cabang ini tidak menjaga apa pun.
  if (!isProtected && !isAuthRoute) {
    return NextResponse.next({ request });
  }

  // Kumpulkan SEMUA cookie yang ditulis Supabase (set/refresh maupun hapus,
  // termasuk chunk `.0`/`.1` dan cookie PKCE), lalu terapkan pada response
  // apa pun yang dikembalikan — `NextResponse.next` MAUPUN redirect — agar
  // session Supabase tidak hilang ketika proxy melakukan redirect.
  const pendingCookies: {
    name: string;
    value: string;
    options?: CookieOptions;
  }[] = [];

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        // Perbarui juga request agar pembacaan berikutnya memakai nilai baru.
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        pendingCookies.push(...cookiesToSet);
      },
    },
  });

  // Verifikasi sesi terhadap server Supabase Auth (bukan hanya membaca cookie)
  // dan segarkan access token bila kedaluwarsa; cookie baru ditulis via setAll.
  // Pola ini sama seperti sebelumnya; tidak ada pengurangan keamanan.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Role hanya dibutuhkan untuk rute admin dan halaman auth. Rute keuangan
  // pribadi tidak perlu query tambahan.
  let isAdminUser = false;
  if (user && (isAdminRoute || isAuthRoute)) {
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    isAdminUser = roleRow?.role === "admin";
  }

  // Terapkan seluruh cookie sesi Supabase (bila ada) ke response akhir.
  // Urutan penerapan dipertahankan; entri terakhir menang. Hapus-cookie
  // (value "" + expiry) juga diteruskan apa adanya.
  const applySessionCookies = (response: NextResponse): NextResponse => {
    for (const { name, value, options } of pendingCookies) {
      response.cookies.set(name, value, options);
    }
    return response;
  };

  if (isProtected && !user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("redirect", pathname);
    return applySessionCookies(NextResponse.redirect(redirectUrl));
  }

  // Member (dan pengguna tanpa role valid) tidak boleh membuka area admin.
  // Pemeriksaan sebenarnya tetap dilakukan lagi di server layout/page & RPC.
  if (isAdminRoute && !isAdminUser) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/dashboard";
    redirectUrl.search = "";
    return applySessionCookies(NextResponse.redirect(redirectUrl));
  }

  if (isAuthRoute && user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = isAdminUser ? "/admin" : "/dashboard";
    redirectUrl.search = "";
    return applySessionCookies(NextResponse.redirect(redirectUrl));
  }

  return applySessionCookies(NextResponse.next({ request }));
}
