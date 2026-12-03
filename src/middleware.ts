import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { homeForRole, isWithin, safeNextPath } from "@/lib/auth/redirects";
import type { UserRole } from "@/lib/supabase/database.types";

const ADMIN_AUTH_PAGES = ["/admin/login", "/admin/forgot-password", "/admin/update-password"];

const AREA_ROLE: { base: string; role: UserRole }[] = [
  { base: "/admin", role: "admin" },
  { base: "/company", role: "company" },
  { base: "/contractor", role: "contractor" },
];

/** Redirect while keeping any auth cookies refreshed by updateSession. */
function redirectTo(request: NextRequest, sessionResponse: NextResponse, pathname: string, params?: Record<string, string>) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  for (const [key, value] of Object.entries(params ?? {})) url.searchParams.set(key, value);
  const redirect = NextResponse.redirect(url);
  sessionResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export async function middleware(request: NextRequest) {
  const { response, supabase, user } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  const isAdminAuthPage = ADMIN_AUTH_PAGES.includes(pathname);
  const area = isAdminAuthPage ? undefined : AREA_ROLE.find((a) => isWithin(pathname, a.base));
  const isOnboarding = isWithin(pathname, "/onboarding");
  const isLogin = pathname === "/login";

  if (!area && !isOnboarding && !isLogin && !isAdminAuthPage) {
    return response;
  }

  if (!supabase || !user) {
    if (area?.role === "admin") return redirectTo(request, response, "/admin/login");
    if (area || isOnboarding) return redirectTo(request, response, "/login", { next: pathname + search });
    return response;
  }

  // public.profiles.role is the source of truth for authorization
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();

  if (!profile) {
    if (isLogin || isAdminAuthPage) return response;
    return redirectTo(request, response, area?.role === "admin" ? "/admin/login" : "/login", { error: "profile_missing" });
  }

  const role = profile.role;

  if (isLogin) {
    const next = safeNextPath(request.nextUrl.searchParams.get("next"), role);
    return redirectTo(request, response, next ?? homeForRole(role));
  }

  if (isAdminAuthPage) {
    // A password-recovery link signs the admin in before they set a new password
    if (pathname === "/admin/update-password") return response;
    return redirectTo(request, response, homeForRole(role));
  }

  if (isOnboarding) {
    if (role === "admin") return redirectTo(request, response, "/admin");
    // The onboarding page itself redirects users whose setup is already complete
    response.headers.set("Cache-Control", "no-store, must-revalidate");
    return response;
  }

  if (area && role !== area.role) {
    return redirectTo(request, response, homeForRole(role));
  }

  // Prevent caching of protected pages (back button after logout)
  response.headers.set("Cache-Control", "no-store, must-revalidate");
  response.headers.set("Pragma", "no-cache");
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
