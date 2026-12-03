import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

/**
 * Profile claiming is deferred to a future release. The route stays so old
 * bookmarks resolve; the profile_claims table and its data are untouched.
 */
export default function AdminClaimsPage() {
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[40px] sm:leading-[1.08]">Profile claims</h1>
      <div className="mt-4">
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="Planned for a future update"
          description="Business owners can't claim team-added listings in this release. Team-added companies and contractors stay fully manageable from the Companies and Contractors pages."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild size="sm"><Link href="/admin/companies">Manage companies</Link></Button>
              <Button asChild size="sm" variant="outline"><Link href="/admin/contractors">Manage contractors</Link></Button>
            </div>
          }
        />
      </div>
    </div>
  );
}
