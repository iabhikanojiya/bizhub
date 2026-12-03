import { DashboardShell } from "@/components/layout/dashboard-shell";
import { contractorNav, contractorSidebar } from "@/components/layout/nav-config";
import { requireRole } from "@/lib/supabase/auth";
import { redirect } from "next/navigation";
import { getMyBusiness } from "@/lib/business";
import { getViewer } from "@/lib/viewer";

export default async function ContractorLayout({ children }: { children: React.ReactNode }) {
  await requireRole("contractor");
  const [me, viewer] = await Promise.all([getMyBusiness(), getViewer()]);
  // Setup must be finished before using the workspace
  if (me.kind !== "contractor" || !me.complete) redirect("/onboarding");
  const contractor = me.kind === "contractor" ? me : null;

  return (
    <DashboardShell
      sidebar={contractorSidebar}
      bottomNav={contractorNav}
      portalLabel="Contractor"
      viewer={viewer}
      verification={{ status: me.contractor?.verification_status ?? "unverified", href: "/contractor#verification" }}
      accountName={contractor?.contractor?.business_name}
      profileStatus={
        contractor
          ? {
              complete: contractor.complete,
              missing: contractor.missing,
              href: "/contractor/profile",
              unlocks: "contact companies and send enquiries",
            }
          : undefined
      }
    >
      {children}
    </DashboardShell>
  );
}
