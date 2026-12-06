"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

export type ClaimTarget = { kind: "company" | "contractor"; id: string; business_name: string; phone: string | null };

/** wa.me wants digits only, with country code. Indian 10-digit mobiles get 91. */
function whatsappNumber(phone: string | null): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits.length >= 11 ? digits : "";
}

/** Admin: create a one-time claim link for a team-added company or contractor and share it. Render with key={target?.id} so each listing starts fresh. */
export function ClaimLinkDialog({ target, onClose }: { target: ClaimTarget | null; onClose: () => void }) {
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    const supabase = createClient();
    const request =
      target.kind === "company"
        ? supabase.rpc("create_company_claim_invite", { p_company_id: target.id })
        : supabase.rpc("create_contractor_claim_invite", { p_contractor_id: target.id });
    request.then(({ data, error }) => {
        if (cancelled) return;
        if (error?.code === "PGRST202") setError("Claim links aren't set up on the database yet. Run the latest claim-invite migrations in Supabase.");
        else if (error || !data) setError(error ? friendlyError(error) : "We couldn't create a link. Please try again.");
        else setLink(`${window.location.origin}/claim/${data}`);
      });
    return () => {
      cancelled = true;
    };
  }, [target]);

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Select the link and copy it manually.");
    }
  }

  const message = target && link
    ? target.kind === "company"
      ? `Hello! Your company "${target.business_name}" is listed on BizHub. Claim it to post manpower requirements and hear from verified contractors: ${link}`
      : `Hello! Your business "${target.business_name}" is listed on BizHub. Claim it to update your details and get enquiries from companies: ${link}`
    : "";
  const waNumber = whatsappNumber(target?.phone ?? null);
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;

  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Claim link for {target?.business_name}</DialogTitle>
          <DialogDescription>
            Send this to the business owner. They sign in with Google and take over this listing. The link works once and
            expires in 14 days. Creating a new link cancels the previous one.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
        ) : !link ? (
          <div className="flex items-center gap-2 py-4 text-sm text-ink-mute"><Loader2 className="h-4 w-4 animate-spin" /> Creating link…</div>
        ) : (
          <div className="space-y-4">
            <input
              readOnly
              value={link}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Claim link"
              className="h-11 w-full rounded-2xl border border-stone-200 bg-paper px-3.5 font-mono text-xs text-ink-soft"
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" className="flex-1" onClick={copy}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy link"}
              </Button>
              <Button asChild variant="success" className="flex-1">
                <a href={waHref} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" /> {waNumber ? "Send on WhatsApp" : "Share on WhatsApp"}
                </a>
              </Button>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <Button variant="ghost" onClick={onClose}>Done</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
