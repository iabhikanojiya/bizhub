import Link from "next/link";
import { redirect } from "next/navigation";
import { PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-parts";
import { RequirementManager } from "@/components/workspace/requirement-manager";
import { getMyBusiness } from "@/lib/business";
import { listMyRequirements } from "@/lib/data/workspace";

export const metadata = { title: "My requirements" };

export default async function CompanyRequirementsPage() {
  const me = await getMyBusiness();
  if (me.kind !== "company") redirect("/login");
  if (!me.company) redirect("/onboarding");
  const items = await listMyRequirements(me.company.id);

  return (
    <div>
      <PageHeader
        eyebrow="Requirements"
        title="My requirements"
        description="Publish, close and track your manpower requirements and the enquiries they receive."
        action={
          <Button variant="accent" size="lg" asChild>
            <Link href="/company/requirements/new">
              <PlusCircle /> Post requirement
            </Link>
          </Button>
        }
      />
      <RequirementManager items={items} />
    </div>
  );
}
