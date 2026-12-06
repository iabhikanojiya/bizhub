"use client";

import { LoadingState } from "@/components/ui/states";
import { useEffect, useState } from "react";
import { EnquiryList } from "@/components/enquiry-list";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { friendlyError } from "@/lib/errors";

export default function AdminEnquiriesPage() {
  const supabase = createClient();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function fetchRows() {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from("enquiries")
      .select("*, companies(name, claimed_by), contractors(business_name, claimed_by), requirements(title)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) {
      setError(friendlyError(error, "Couldn\'t load this page. Please retry."));
      toast.error(friendlyError(error));
    } else {
      type Row = {
        id: string;
        initiated_by: string;
        company_id: string | null;
        contractor_id: string | null;
        requirement_id: string | null;
        message: string;
        status: string;
        created_at: string;
        companies: { name: string; claimed_by: string | null } | null;
        contractors: { business_name: string; claimed_by: string | null } | null;
        requirements: { title: string } | null;
      };
      const mapped = ((data ?? []) as unknown as Row[]).map((e) => {
        const company = e.companies?.name ?? "Company";
        const contractor = e.contractors?.business_name ?? "Contractor";
        const fromContractor = !!e.contractors && e.contractors.claimed_by === e.initiated_by;
        return {
          id: e.id,
          fromUserId: e.initiated_by,
          fromRole: fromContractor ? ("contractor" as const) : ("company" as const),
          fromName: fromContractor ? contractor : company,
          toUserId: "",
          toName: fromContractor ? company : contractor,
          requirementId: e.requirement_id ?? undefined,
          subjectType: e.requirement_id ? ("requirement" as const) : ("contractor" as const),
          subjectId: e.requirement_id ?? e.contractor_id ?? "",
          subjectTitle: e.requirements?.title ?? "Direct enquiry",
          message: e.message,
          status: e.status,
          createdAt: e.created_at,
          // The receiving side has no owner yet (team-added, unclaimed)
          awaitingOwner: fromContractor ? !!e.companies && !e.companies.claimed_by : !!e.contractors && !e.contractors.claimed_by,
        };
      });
      setRows(mapped);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchRows();
  }, []);

  if (loading) {
    return (
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[40px] sm:leading-[1.08]">Enquiries</h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft">Platform-wide enquiry activity.</p>
        <LoadingState className="mt-6" />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[40px] sm:leading-[1.08]">Enquiries</h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft">Platform-wide enquiry activity.</p>
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error} <button onClick={fetchRows} className="ml-2 font-semibold underline">Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[40px] sm:leading-[1.08]">Enquiries</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft">Every enquiry between companies and contractors across BizHub.</p>
      <div className="mt-4">
        <EnquiryList enquiries={rows as any} emptyHint="No enquiries yet. Enquiries between companies and contractors will appear here." />
      </div>
    </div>
  );
}
