import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  isInvalidRefreshTokenError,
  isSupabaseSessionCookieName,
} from "@/lib/supabase/auth-cookies";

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

// Endpoint analytics memakai client server yang membaca cookie sesi. Verifikasi
// di sini mencegah refresh token yang sudah mati dipakai berulang oleh RPC,
// tanpa perlu memanggil Supabase untuk request anonim.
const ANALYTICS_TRACK_PATH = "/api/analytics/track";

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
        isSupabaseSessionCookieName(cookie.name) && cookie.value.length > 0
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
  // halaman publik murni tidak memakai hasil `getUser()` sama sekali, jadi
  // tidak memerlukan verifikasi sesi server-side maupun refresh cookie di sini.
  // Sesi tetap diverifikasi + di-refresh (single-use refresh token) pada rute
  // terproteksi, halaman auth, dan endpoint analytics yang membaca cookie sesi.
  // Keamanan tidak dikurangi karena cabang ini tidak menjaga apa pun.
  const needsSessionCheck =
    isProtected || isAuthRoute || pathname === ANALYTICS_TRACK_PATH;

  if (!needsSessionCheck) {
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
  // Dibungkus try/catch agar gangguan jaringan tidak membuat proxy 500.
  let user: { id: string } | null = null;
  let authError: unknown = null;

  try {
    const { data, error } = await supabase.auth.getUser();
    user = data.user;
    authError = error;
  } catch (error) {
    authError = error;
  }

  // Refresh token yang sudah tidak ada/di-rotasi membuat getUser() gagal.
  // Jangan biarkan cookie lama terus memicu percobaan refresh: hapus seluruh
  // cookie sesi Supabase (termasuk chunk) di response sekaligus dari request,
  // sehingga request berikutnya langsung dianggap anonim tanpa memanggil
  // Supabase lagi. Error jaringan sesaat tidak masuk kategori ini.
  if (!user && isInvalidRefreshTokenError(authError)) {
    const clearOptions: CookieOptions = {
      path: "/",
      maxAge: 0,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
    };

    for (const { name } of request.cookies.getAll()) {
      if (!isSupabaseSessionCookieName(name)) continue;
      request.cookies.delete(name);
      pendingCookies.push({ name, value: "", options: clearOptions });
    }
  }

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
