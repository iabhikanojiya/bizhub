"use client";

import { useState } from "react";
import { Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClaimLinkDialog, type ClaimTarget } from "@/components/admin/claim-link-dialog";

/** On an enquiry sent to an unclaimed listing: remind the admin and offer a claim link. */
export function UnclaimedEnquiryBanner({ target }: { target: ClaimTarget }) {
  const [open, setOpen] = useState<ClaimTarget | null>(null);
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <p className="min-w-0 flex-1">
        <span className="font-semibold">Waiting for owner.</span> {target.business_name} hasn&apos;t claimed its listing, so nobody has seen this
        enquiry yet. Pass it on and send them a claim link; once they claim, it appears in their inbox.
      </p>
      <Button size="sm" variant="accent" onClick={() => setOpen(target)}>
        <Link2 className="h-4 w-4" /> Send claim link
      </Button>
      <ClaimLinkDialog key={`claim-${open?.id ?? "closed"}`} target={open} onClose={() => setOpen(null)} />
    </div>
  );
}
