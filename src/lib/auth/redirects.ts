/**
 * Role-aware redirect helpers shared by middleware, the OAuth callback and server code.
 * Safe to import from Edge (middleware) and Node runtimes — no server-only APIs.
 */
import type { UserRole } from "@/lib/supabase/database.types";

const ROLE_HOME: Record<UserRole, string> = {
  admin: "/admin",
  company: "/company",
  contractor: "/contractor",
};

/** Public listing pages a signed-in user may be returned to after login. */
const PUBLIC_RETURN_PATHS = ["/contractors", "/companies", "/requirements"];

/** Where a user belongs. Users without a role have not finished onboarding. */
export function homeForRole(role: UserRole | null | undefined): string {
  return role ? ROLE_HOME[role] : "/onboarding";
}

/** Segment-aware prefix match: "/contractor" matches "/contractor/x" but not "/contractors". */
export function isWithin(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * Validate a post-login destination. Only internal paths inside the user's own
 * area are allowed; anything else (absolute URLs, protocol-relative "//host",
 * backslash tricks, another role's area) returns null.
 */
export function safeNextPath(next: string | null | undefined, role: UserRole | null | undefined): string | null {
  if (!next || !role) return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  let url: URL;
  try {
    url = new URL(next, "http://internal.invalid");
  } catch {
    return null;
  }
  if (url.origin !== "http://internal.invalid") return null;
  // Own dashboard area, or a public marketplace page the user came from
  const allowed = isWithin(url.pathname, ROLE_HOME[role]) || PUBLIC_RETURN_PATHS.some((p) => isWithin(url.pathname, p));
  if (!allowed) return null;
  return url.pathname + url.search;
}

/** True when the Supabase user has a Google identity. */
export function hasGoogleIdentity(user: { app_metadata?: Record<string, unknown> } | null | undefined): boolean {
  const meta = user?.app_metadata ?? {};
  const providers = Array.isArray(meta.providers) ? (meta.providers as unknown[]) : [];
  return meta.provider === "google" || providers.includes("google");
}
