import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Database, Bell, CreditCard } from "lucide-react";

export default function AdminSettingsPage() {
  const rows = [
    { icon: ShieldCheck, title: "Authorization", desc: "Phase 1 has no real auth. The future backend must enforce roles server-side with Supabase RLS — never trust client-side checks.", badge: "Later phase" },
    { icon: Database, title: "Data source", desc: "All screens read live data from Supabase. Contact details are stored in private tables visible only to complete profiles.", badge: "Live" },
    { icon: Bell, title: "Notifications", desc: "Enquiry alerts are not sent yet. Companies and contractors sign in with Google; admins sign in with email and password. Profile claiming is planned for a future update.", badge: "Later phase" },
    { icon: CreditCard, title: "Payments & contracts", desc: "Explicitly out of scope for Phase 1. No billing, escrow, invoicing or payroll UI.", badge: "Out of scope" },
  ];
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[40px] sm:leading-[1.08]">Settings & phase notes</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft">What&apos;s stubbed now and where it will live later.</p>
      <div className="mt-4 space-y-3">
        {rows.map((r) => (
          <Card key={r.title}>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 font-semibold"><r.icon className="h-5 w-5 text-brand-700" />{r.title}</span>
              <Badge variant="default">{r.badge}</Badge>
            </CardHeader>
            <CardContent><CardDescription>{r.desc}</CardDescription></CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
