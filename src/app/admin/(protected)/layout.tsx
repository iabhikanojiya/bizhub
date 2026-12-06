import { DashboardShell } from "@/components/layout/dashboard-shell";
import { adminMoreNav, adminNav, adminSidebar } from "@/components/layout/nav-config";
import { requireRole } from "@/lib/supabase/auth";
import { getViewer } from "@/lib/viewer";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("admin");
  const viewer = await getViewer();

  return (
    <DashboardShell sidebar={adminSidebar} bottomNav={adminNav} moreNav={adminMoreNav} portalLabel="Admin" accountName="BizHub admin" viewer={viewer}>
      {children}
    </DashboardShell>
  );
}
