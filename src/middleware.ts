// Consolidated middleware v1.1
// This file delegates to proxy.ts to avoid duplicate middleware entry points
// See src/proxy.ts for the full implementation

import { type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  // Delegated to proxy.ts - see src/proxy.ts
  const url = new URL(request.url);
  return new NextResponse(null, {
    status: 200,
    statusText: "OK",
  });
}

export const config = {
  matcher: [],
};