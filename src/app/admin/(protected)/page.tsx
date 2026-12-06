import Link from "next/link";
import { Building2, Users, FileText, Inbox, UserCheck, ShieldCheck, ArrowRight, ClipboardList } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/layout/page-parts";
import { createClient } from "@/lib/supabase/server";

export default async function AdminOverview() {
  const supabase = await createClient();

  // Fetch real counts in parallel
  const [
    { count: companiesCount },
    { count: contractorsCount },
    { count: requirementsCount },
    { count: enquiriesCount },
    { count: publishedCount },
    { data: unclaimedCompanies },
    { data: unclaimedContractors },
    { data: pendingCompanies },
    { data: pendingContractors },
    { count: pendingClaimsCount },
  ] = await Promise.all([
    supabase.from("companies").select("id", { count: "exact", head: true }),
    supabase.from("contractors").select("id", { count: "exact", head: true }),
    supabase.from("requirements").select("id", { count: "exact", head: true }),
    supabase.from("enquiries").select("id", { count: "exact", head: true }),
    supabase.from("requirements").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("companies").select("id").is("claimed_by", null).limit(100),
    supabase.from("contractors").select("id").is("claimed_by", null).limit(100),
    supabase.from("companies").select("id").eq("verification_status", "pending").limit(100),
    supabase.from("contractors").select("id").eq("verification_status", "pending").limit(100),
    supabase.from("profile_claims").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  const totalCompanies = companiesCount ?? 0;
  const totalContractors = contractorsCount ?? 0;
  const totalRequirements = requirementsCount ?? 0;
  const totalEnquiries = enquiriesCount ?? 0;
  const unclaimed = (unclaimedCompanies?.length ?? 0) + (unclaimedContractors?.length ?? 0);
  const pendingVerif = (pendingCompanies?.length ?? 0) + (pendingContractors?.length ?? 0);

  const pendingClaims = pendingClaimsCount ?? 0;

  const shortcuts = [
    { href: "/admin/claims", label: "Claim requests", desc: pendingClaims ? `${pendingClaims} waiting for a call` : "No requests waiting" },
    { href: "/admin/companies", label: "Manage listings", desc: `${unclaimed} team-listed profiles managed by admin` },
    { href: "/admin/verification", label: "Verify businesses", desc: `${pendingVerif} pending checks` },
    { href: "/admin/requirements", label: "Manage requirements", desc: `${publishedCount ?? 0} published` },
  ];

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[40px] sm:leading-[1.08]">Admin overview</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft">Curate supply, verify businesses and keep requirements healthy.</p>
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Companies" value={totalCompanies} icon={Building2} />
        <StatCard label="Contractors" value={totalContractors} icon={Users} />
        <StatCard label="Requirements" value={totalRequirements} icon={FileText} />
        <StatCard label="Enquiries" value={totalEnquiries} icon={Inbox} />
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <StatCard label="Team-listed profiles" value={unclaimed} icon={UserCheck} hint="no owner account" />
        <StatCard label="Pending verification" value={pendingVerif} icon={ShieldCheck} />
        <StatCard label="Claim requests" value={pendingClaims} icon={ClipboardList} hint="waiting for a call" />
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {shortcuts.map((s) => (
          <Link key={s.href} href={s.href}>
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader><CardTitle className="text-[15px]">{s.label}</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-ink-mute">{s.desc}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand-700">Open <ArrowRight className="h-4 w-4" /></span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
