"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, BadgeInfo, CheckCircle2, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/label";
import { Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/forms/form-parts";
import { enquirySchema, type EnquiryFormValues } from "@/schemas";
import { sendEnquiry, type EnquiryTarget } from "@/lib/actions/enquiry";

/**
 * Who is looking at the page, computed on the server:
 *  - anon: must log in
 *  - incomplete: must finish their profile first
 *  - ready: can send
 *  - hidden: own listing, admin, or the wrong side of the marketplace
 */
export type EnquiryViewer =
  | { state: "anon" }
  | { state: "incomplete"; profileHref: string }
  | { state: "ready" }
  | { state: "hidden" }
  | { state: "sent"; status: "new" | "contacted" | "in_progress" | "closed"; href: string };

const SENT_LABEL = { new: "awaiting reply", contacted: "contacted", in_progress: "in progress", closed: "closed" } as const;

export function EnquiryDialog({
  target,
  targetName,
  contextLabel,
  viewer,
  loginNext,
  triggerLabel = "Send enquiry",
  placeholder = "Introduce your business, the number of workers you can supply, timelines and rates…",
  unclaimed = false,
}: {
  target: EnquiryTarget;
  targetName: string;
  contextLabel: string;
  viewer: EnquiryViewer;
  loginNext: string;
  triggerLabel?: string;
  placeholder?: string;
  /** Team-added listing that its owner hasn't claimed yet: the BizHub team passes the enquiry on */
  unclaimed?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<{ message: string; profileHref?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EnquiryFormValues>({ resolver: zodResolver(enquirySchema), defaultValues: { message: "" } });

  if (viewer.state === "hidden") return null;

  if (viewer.state === "sent") {
    return (
      <Link
        href={viewer.href}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-moss-700/25 bg-moss-100 px-5 text-sm font-semibold text-moss-800 transition-colors hover:bg-moss-100/70"
      >
        <CheckCircle2 size={18} aria-hidden="true" /> Enquiry sent · {SENT_LABEL[viewer.status]}
      </Link>
    );
  }

  if (viewer.state === "anon" || viewer.state === "incomplete") {
    const href = viewer.state === "anon" ? `/login?next=${encodeURIComponent(loginNext)}` : `${viewer.profileHref}?next=${encodeURIComponent(loginNext)}`;
    return (
      <Button variant="accent" size="lg" className="w-full" asChild>
        <Link href={href}>
          <Send aria-hidden="true" /> {viewer.state === "anon" ? `Log in to ${triggerLabel.toLowerCase()}` : "Complete profile to enquire"}
        </Link>
      </Button>
    );
  }

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      const res = await sendEnquiry(target, values.message);
      if (res.ok) {
        setSent(true);
        toast.success(`Enquiry sent to ${targetName}`);
        return;
      }
      setServerError({ message: res.message, profileHref: res.profileHref });
    });
  });

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next && sent) {
      setSent(false);
      reset();
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="accent" size="lg" className="w-full">
          <Send aria-hidden="true" /> {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        {sent ? (
          <div className="py-4 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-moss-100 text-moss-800" aria-hidden="true">
              <CheckCircle2 size={30} />
            </span>
            <DialogTitle className="mt-5">Enquiry sent</DialogTitle>
            <DialogDescription className="mx-auto mt-2 max-w-sm">
              {unclaimed
                ? `Our team will make sure ${targetName} receives your message, and you'll be notified when they reply. You can track it from your dashboard.`
                : `${targetName} will see your message in their Enquiries inbox. You can track it from your dashboard.`}
            </DialogDescription>
            <Button className="mt-6" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="grid gap-5" noValidate>
            <DialogHeader>
              <DialogTitle>Enquire with {targetName}</DialogTitle>
              <DialogDescription>{contextLabel}</DialogDescription>
            </DialogHeader>
            {serverError && (
              <FormAlert>
                {serverError.message}{" "}
                {serverError.profileHref && (
                  <Link href={serverError.profileHref} className="inline-flex items-center gap-1 font-semibold underline">
                    Complete profile <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                )}
              </FormAlert>
            )}
            {unclaimed && (
              <div className="flex gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-800">
                <BadgeInfo size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <p>
                  <span className="font-semibold">Unclaimed profile.</span> This listing was added by the BizHub team. The owner hasn&apos;t claimed it
                  yet, so our team will make sure your enquiry reaches them, and you&apos;ll be notified when they reply.
                </p>
              </div>
            )}
            <Field label="Your message" required error={errors.message?.message} hint="10–1000 characters. Your business profile is shared with this message.">
              <Textarea {...register("message")} rows={6} placeholder={placeholder} />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={pending} aria-busy={pending}>
                {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
                {pending ? "Sending…" : "Send enquiry"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
