import type { UserRole } from "@/lib/supabase/database.types";

export type Viewer = {
  id: string;
  /** Unread notifications at render time */
  unread: number;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  role: UserRole | null;
  dashboardHref: string;
  profileHref: string | null;
};
