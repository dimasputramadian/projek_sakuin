import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAnalyticsPathAllowed } from "@/lib/analytics";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  // Endpoint ini tidak pernah mengembalikan detail error ke client agar tidak
  // menjadi jalur enumerasi. Validasi sebenarnya tetap dilakukan di database.
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object") {
      return new NextResponse(null, { status: 204 });
    }

    const payload = body as Record<string, unknown>;
    const path = typeof payload.path === "string" ? payload.path : "";
    const visitorId =
      typeof payload.visitor_id === "string" ? payload.visitor_id : "";

    if (!isAnalyticsPathAllowed(path) || !UUID_PATTERN.test(visitorId)) {
      return new NextResponse(null, { status: 204 });
    }

    const supabase = await createClient();
    await supabase.rpc("track_page_view", {
      p_path: path,
      p_visitor_id: visitorId,
    });
  } catch {
    // Abaikan kegagalan tracking; analitik tidak boleh mengganggu aplikasi.
  }

  return new NextResponse(null, { status: 204 });
}
