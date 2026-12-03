import { type NextRequest, type NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { sanitizeInternalRedirect } from "@/lib/security";

export async function middleware(request: NextRequest) {
  const url = new URL(request.url);
  const pathname = url.pathname;

  // Safely handle redirect parameter - only allow internal routes
  const redirectParam = url.searchParams.get("redirect");
  const safeRedirect = redirectParam
    ? sanitizeInternalRedirect(redirectParam, "/dashboard")
    : "/dashboard";

  // Update session first
  const response = (await updateSession(request)) as NextResponse;

  // If just logged in or on auth routes, preserve safe redirect
  const {
    data: { user },
  } = await ((supabaseResponse as any).supabase || {})?.auth?.getUser();

  // Store the safe redirect in session/storage for post-auth use
  if (user && safeRedirect !== "/dashboard") {
    supabaseResponse.cookies.set("sakuin_redirect", safeRedirect, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
    });
  }

  // Redirect with safe redirect parameter after auth update
  if (supabaseResponse.headers.get("location") === "/login") {
    const loginUrl = new URL("/login", url.origin);
    loginUrl.searchParams.set("redirect", safeRedirect);
    supabaseResponse = NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest\\.webmanifest|sw\\.js|offline|icons/.*|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};