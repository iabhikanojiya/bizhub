import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getOwnProfile } from "@/lib/supabase/session";
import type { Database } from "@/lib/supabase/database.types";
import { homeForRole } from "@/lib/auth/redirects";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type UserRole = Profile["role"];

/**
 * Get current authenticated user (from Supabase Auth) and their profile (from public.profiles)
 * Profile is source of truth for role.
 */
export async function getCurrentUser() {
  const supabase = await createClient();
  const user = await getAuthUser();
  if (!user) return { user: null, profile: null, supabase };
  // Shared with the header / page in the same request (see session.ts)
  const { profile, error: lookupError } = await getOwnProfile(user.id);
  const profileError = lookupError ?? (profile ? null : { message: "Profile not found" });

  // If profile missing but user exists, it may be that trigger hasn't created yet or RLS blocks.
  // Try once more with maybe not found - return user without profile
  if (profileError) {
    // Profile not found is not fatal - new user may not have profile yet due to trigger delay
    // Return user with null profile so caller can handle
    return { user, profile: null as Profile | null, supabase, profileError };
  }

  return { user, profile: profile as Profile, supabase };
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const { profile } = await getCurrentUser();
  return profile;
}

/**
 * Require authenticated user, redirect to /login if not
 */
export async function requireAuth(): Promise<{ user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>["user"]>; profile: Profile }> {
  const { user, profile } = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (!profile) {
    // If user exists but profile missing, redirect to login with error
    // This can happen if trigger failed or profile creation delayed
    redirect("/login?error=profile_missing");
  }
  return { user: user!, profile: profile as Profile };
}

/**
 * Require specific role, redirect based on actual profile role if mismatch.
 * Users without a role have not finished onboarding and are sent there.
 * Prevents IDOR/role escalation
 */
export async function requireRole(allowed: NonNullable<UserRole> | NonNullable<UserRole>[]): Promise<{ user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>["user"]>; profile: Profile & { role: NonNullable<UserRole> } }> {
  const allowedRoles = Array.isArray(allowed) ? allowed : [allowed];
  const { user, profile } = await requireAuth();

  if (!profile.role || !allowedRoles.includes(profile.role)) {
    redirect(homeForRole(profile.role));
  }

  return { user, profile: profile as Profile & { role: NonNullable<UserRole> } };
}
