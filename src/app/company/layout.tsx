import { DashboardShell } from "@/components/layout/dashboard-shell";
import { companyNav, companySidebar } from "@/components/layout/nav-config";
import { requireRole } from "@/lib/supabase/auth";
import { redirect } from "next/navigation";
import { getMyBusiness } from "@/lib/business";
import { getViewer } from "@/lib/viewer";

export default async function CompanyLayout({ children }: { children: React.ReactNode }) {
  // Server-side role protection — source of truth is public.profiles.role
  await requireRole("company");
  const [me, viewer] = await Promise.all([getMyBusiness(), getViewer()]);
  // Setup must be finished before using the workspace
  if (me.kind !== "company" || !me.complete) redirect("/onboarding");
  const company = me.kind === "company" ? me : null;

  return (
    <DashboardShell
      sidebar={companySidebar}
      bottomNav={companyNav}
      portalLabel="Company"
      viewer={viewer}
      verification={{ status: me.company?.verification_status ?? "unverified", href: "/company#verification" }}
      accountName={company?.company?.name}
      profileStatus={
        company
          ? { complete: company.complete, missing: company.missing, href: "/company/profile", unlocks: "post requirements" }
          : undefined
      }
    >
      {children}
    </DashboardShell>
  );
}
