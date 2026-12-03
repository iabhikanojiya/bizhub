import { BadgeCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ClaimStatus, EnquiryStatus, RequirementStatus, VerificationStatus } from "@/types";

export function VerifiedBadge({ status, showUnverified = true }: { status: VerificationStatus; showUnverified?: boolean }) {
  if (status === "verified")
    return (
      <Badge variant="verified">
        <BadgeCheck size={13} aria-hidden="true" /> Verified
      </Badge>
    );
  if (status === "pending") return <Badge variant="pending">Verification pending</Badge>;
  if (!showUnverified) return null;
  return <Badge variant="default">Unverified</Badge>;
}

export function ClaimedBadge({ status }: { status: ClaimStatus }) {
  if (status === "claimed") return <Badge variant="claimed">Owner-managed</Badge>;
  return <Badge variant="unclaimed">Team-listed</Badge>;
}

const reqVariant: Record<RequirementStatus, "published" | "draft" | "closed" | "expired"> = {
  published: "published",
  draft: "draft",
  closed: "closed",
  expired: "expired",
};

export function RequirementStatusBadge({ status }: { status: RequirementStatus }) {
  return <Badge variant={reqVariant[status]} className="capitalize">{status}</Badge>;
}

const enqVariant: Record<EnquiryStatus, "new" | "contacted" | "in_progress" | "closed"> = {
  new: "new",
  contacted: "contacted",
  in_progress: "in_progress",
  closed: "closed",
};

export function EnquiryStatusBadge({ status }: { status: EnquiryStatus }) {
  return <Badge variant={enqVariant[status]} className="capitalize">{status.replace("_", " ")}</Badge>;
}
