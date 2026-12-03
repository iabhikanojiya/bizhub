/**
 * Who is looking at a public page — used by the site header to show the
 * signed-in user's menu and role-specific navigation.
 */
import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getOwnProfile, perRequest } from "@/lib/supabase/session";
import type { Viewer } from "@/components/layout/viewer-types";

export const getViewer = perRequest(async (): Promise<Viewer | null> => {
  const user = await getAuthUser();
  if (!user) return null;

  const supabase = await createClient();
  // Profile (shared with the rest of the request) and unread count in parallel
  const [{ profile }, { count: unread }] = await Promise.all([
    getOwnProfile(user.id),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("is_read", false),
  ]);
  if (!profile) return null;

  const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;
  const name = profile.full_name || meta.full_name || meta.name || profile.email?.split("@")[0] || "Account";
  const avatarUrl = profile.avatar_url || meta.avatar_url || meta.picture || null;
  const role = profile.role;

  return {
    id: user.id,
    unread: unread ?? 0,
    name,
    email: profile.email ?? user.email ?? null,
    avatarUrl,
    role,
    dashboardHref: role === "company" ? "/company" : role === "contractor" ? "/contractor" : role === "admin" ? "/admin" : "/onboarding",
    profileHref: role === "company" ? "/company/profile" : role === "contractor" ? "/contractor/profile" : null,
  };
});
