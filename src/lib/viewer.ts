/**
 * Who is looking at a public page — used by the site header to show the
 * signed-in user's menu and role-specific navigation.
 */
import { createClient } from "@/lib/supabase/server";
import type { Viewer } from "@/components/layout/viewer-types";

export async function getViewer(): Promise<Viewer | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, email, avatar_url")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return null;

  const { count: unread } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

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
}
