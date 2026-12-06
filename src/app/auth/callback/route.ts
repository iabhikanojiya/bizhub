import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { homeForRole, isClaimPath, safeNextPath } from "@/lib/auth/redirects";

type CookieToSet = { name: string; value: string; options?: Parameters<NextResponse["cookies"]["set"]>[2] };

/**
 * Absolute URL for an internal path on the host the browser actually used.
 * Session cookies are per host, so a redirect from 127.0.0.1 to localhost (or a
 * proxy's internal host) would lose the session. `path` is always an internal
 * path built by this file or validated by safeNextPath — never a full URL.
 */
function sameHostUrl(request: NextRequest, path: string): URL {
  const url = request.nextUrl.clone();
  // The Host header is what the browser sent; request.url may name the server's own
  // hostname instead. x-forwarded-host is deliberately not trusted.
  const host = request.headers.get("host")?.trim();
  if (host) url.host = host;
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto === "http" || proto === "https") url.protocol = `${proto}:`;
  const target = new URL(path, "http://internal.invalid");
  url.pathname = target.pathname;
  url.search = target.search;
  url.hash = "";
  return url;
}

/**
 * GET /auth/callback
 * Google OAuth (PKCE) lands here with ?code=… after Supabase Auth.
 * Exchanges the code for a session, then routes by public.profiles.role — the only
 * source of truth for authorization. The ?role hint from the login page only
 * preselects a choice on /onboarding; it never assigns a role.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  // Cookies written during the exchange are applied to whichever redirect we return
  const cookiesToSet: CookieToSet[] = [];
  const redirectTo = (path: string) => {
    const response = NextResponse.redirect(sameHostUrl(request, path));
    cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    return response;
  };
  const toLogin = (error: string) => redirectTo(`/login?error=${error}`);

  // Cancelled consent screen or provider error
  const oauthError = searchParams.get("error");
  if (oauthError) {
    return toLogin(oauthError === "access_denied" ? "oauth_cancelled" : "oauth_failed");
  }

  const code = searchParams.get("code");
  if (!code) return toLogin("oauth_failed");

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://placeholder.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "placeholder-anon-key",
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(list) {
          // Keep request cookies current so later calls in this handler see the new session
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          cookiesToSet.push(...list);
        },
      },
    }
  );

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    console.error("OAuth code exchange failed", exchangeError.message);
    return toLogin("oauth_failed");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return toLogin("oauth_failed");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile) {
    await supabase.auth.signOut();
    return toLogin("profile_missing");
  }

  // Existing account picked the other account type on the login page: don't sign them in
  // as the role they asked for — sign out and explain which role this email already has.
  const chosen = searchParams.get("role");
  if (profile.role && (chosen === "company" || chosen === "contractor") && profile.role !== chosen) {
    await supabase.auth.signOut();
    const response = redirectTo(`/login?error=role_mismatch&existing=${profile.role}&chosen=${chosen}`);
    // Short-lived, so the login page can show which email this is about (kept out of the URL)
    response.cookies.set("wb_notice_email", user.email ?? "", { path: "/login", maxAge: 300, sameSite: "lax" });
    return response;
  }

  // Came from a claim-invite link: back to it, so the owner can take over the listing
  // instead of creating a new one in onboarding
  const nextParam = searchParams.get("next");
  if (isClaimPath(nextParam) && profile.role !== "admin") {
    return redirectTo(nextParam);
  }

  if (!profile.role) {
    const hint = searchParams.get("role");
    return redirectTo(hint === "company" || hint === "contractor" ? `/onboarding?role=${hint}` : "/onboarding");
  }

  const next = safeNextPath(searchParams.get("next"), profile.role);
  return redirectTo(next ?? homeForRole(profile.role));
}
