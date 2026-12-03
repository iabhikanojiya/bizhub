"use client";

import { useState, useTransition } from "react";
import { BadgeCheck, Clock, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { requestVerification } from "@/lib/actions/verification";
import { timeAgo } from "@/lib/format";
import type { VerificationStatus } from "@/lib/supabase/database.types";

export function VerificationCard({
  status,
  note,
  requestedAt,
  gst,
}: {
  status: VerificationStatus;
  note: string | null;
  requestedAt: string | null;
  gst: string | null;
}) {
  const [value, setValue] = useState(gst ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (status === "verified") {
    return (
      <section id="verification" className="flex items-center gap-4 rounded-3xl border border-moss-700/20 bg-moss-100/60 p-5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-moss-800 text-white" aria-hidden="true">
          <BadgeCheck size={24} />
        </span>
        <div>
          <p className="font-display text-lg font-semibold tracking-tight text-ink">Verified business</p>
          <p className="text-sm text-ink-soft">The green Verified badge now shows on your public profile.</p>
        </div>
      </section>
    );
  }

  if (status === "pending") {
    return (
      <section id="verification" className="flex items-center gap-4 rounded-3xl border border-brand-200 bg-brand-50/70 p-5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white" aria-hidden="true">
          <Clock size={22} />
        </span>
        <div>
          <p className="font-display text-lg font-semibold tracking-tight text-ink">Verification under review</p>
          <p className="text-sm text-ink-soft">
            {requestedAt ? `Requested ${timeAgo(requestedAt)}. ` : ""}The WorkBridge team is checking your business details. Your profile shows
            &ldquo;Verification pending&rdquo; until then.
          </p>
        </div>
      </section>
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await requestVerification(value);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      toast.success("Verification requested — we'll review your business soon");
    });
  }

  return (
    <section id="verification" className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-800" aria-hidden="true">
          {note ? <ShieldAlert size={22} /> : <ShieldCheck size={22} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold tracking-tight text-ink">Get the Verified badge</p>
          <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">
            Verified businesses get more trust and replies. Add your GST number to help us check your business faster.
          </p>
          {note && (
            <p className="mt-3 rounded-2xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <span className="font-semibold">Your last request wasn&apos;t approved:</span> {note}
            </p>
          )}
          <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex-1">
              <label htmlFor="verify-gst" className="sr-only">
                GST number (optional)
              </label>
              <Input
                id="verify-gst"
                value={value}
                onChange={(e) => setValue(e.target.value.toUpperCase())}
                placeholder="GSTIN (optional), e.g. 27AAPFU0939F1ZV"
                maxLength={15}
                autoCapitalize="characters"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "verify-gst-error" : undefined}
              />
              {error && (
                <p id="verify-gst-error" className="mt-2 text-[13px] font-medium text-red-700" role="alert">
                  {error}
                </p>
              )}
            </div>
            <Button type="submit" variant="accent" size="lg" disabled={pending} aria-busy={pending}>
              {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}
              {pending ? "Sending…" : note ? "Request again" : "Request verification"}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
