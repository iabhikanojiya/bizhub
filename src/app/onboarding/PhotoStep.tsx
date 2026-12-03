"use client";

import { useFormStatus } from "react-dom";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BannerUpload } from "@/components/forms/banner-upload";
import { finishBannerStep } from "@/lib/actions/banner";
import type { BannerKind } from "@/lib/images";

function Submit({ hasPhoto }: { hasPhoto: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" variant={hasPhoto ? "accent" : "outline"} className="w-full" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
      {hasPhoto ? "Continue" : "Skip for now"}
      {!pending && <ArrowRight aria-hidden="true" />}
    </Button>
  );
}

/** Optional onboarding step: upload a cover photo now, or skip (the card then uses a default photo). */
export default function PhotoStep({
  kind,
  ownerId,
  name,
  currentUrl,
  fallback,
}: {
  kind: BannerKind;
  ownerId: string;
  name: string;
  currentUrl?: string;
  fallback?: { src: string; alt: string };
}) {
  return (
    <div className="mt-8 space-y-6">
      <BannerUpload bare kind={kind} ownerId={ownerId} name={name} currentUrl={currentUrl} fallback={fallback} />
      <form action={finishBannerStep}>
        <Submit hasPhoto={!!currentUrl} />
      </form>
    </div>
  );
}
