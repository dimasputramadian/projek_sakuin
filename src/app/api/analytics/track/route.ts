import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  isInvalidRefreshTokenError,
  isSupabaseSessionCookieName,
} from "@/lib/supabase/auth-cookies";
import {
  ANALYTICS_VISITOR_COOKIE,
  ANALYTICS_VISITOR_COOKIE_MAX_AGE,
  isAnalyticsPathAllowed,
} from "@/lib/analytics";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  // Endpoint ini tidak pernah mengembalikan detail error ke client agar tidak
  // menjadi jalur enumerasi. Validasi sebenarnya tetap dilakukan di database.
  let visitorId: string | null = null;
  let shouldSetVisitorCookie = false;
  let invalidSession = false;

  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object") {
      return new NextResponse(null, { status: 204 });
    }

    const payload = body as Record<string, unknown>;
    const path = typeof payload.path === "string" ? payload.path : "";

    if (!isAnalyticsPathAllowed(path)) {
      return new NextResponse(null, { status: 204 });
    }

    // Identitas tamu berasal dari cookie httpOnly yang dibuat server. UUID
    // kiriman client tidak pernah dipercaya atau dipakai.
    const existingVisitorId = request.cookies.get(
      ANALYTICS_VISITOR_COOKIE
    )?.value;

    if (existingVisitorId && UUID_PATTERN.test(existingVisitorId)) {
      visitorId = existingVisitorId;
    } else {
      visitorId = randomUUID();
      shouldSetVisitorCookie = true;
    }

    const supabase = await createClient();
    const { error } = await supabase.rpc("track_page_view", {
      p_path: path,
      p_visitor_id: visitorId,
    });

    // Defense in depth: bila proxy terlewat, cookie sesi yang refresh token-nya
    // sudah mati dibersihkan di sini agar tidak memicu percobaan refresh terus-
    // menerus pada request berikutnya.
    invalidSession = isInvalidRefreshTokenError(error);
  } catch (error) {
    // Abaikan kegagalan tracking; analitik tidak boleh mengganggu aplikasi.
    invalidSession = isInvalidRefreshTokenError(error);
  }

  if (invalidSession) {
    try {
      const cookieStore = await cookies();
      for (const { name } of cookieStore.getAll()) {
        if (isSupabaseSessionCookieName(name)) {
          cookieStore.delete(name);
        }
      }
    } catch {
      // Cookie store tidak tersedia: abaikan, respons tetap dikirim.
    }
  }

  // Status 200 dipakai saat cookie identitas perlu dikirim; sebagian server
  // HTTP membuang header Set-Cookie pada respons 204 tanpa isi.
  const response = new NextResponse(null, {
    status: visitorId ? 200 : 204,
  });

  if (shouldSetVisitorCookie && visitorId) {
    response.cookies.set(ANALYTICS_VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ANALYTICS_VISITOR_COOKIE_MAX_AGE,
    });
  }

  return response;
}
