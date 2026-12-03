import { PageHeader } from "@/components/layout/page-parts";
import { RequirementBrowse } from "@/components/listing/browse";
import { listOpenRequirements } from "@/lib/data/marketplace";

export const metadata = { title: "Opportunities" };

export default async function ContractorOpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; category?: string; location?: string }>;
}) {
  const [items, sp] = await Promise.all([listOpenRequirements(), searchParams]);
  return (
    <div>
      <PageHeader
        eyebrow="Opportunities"
        title="Open requirements"
        description="Live manpower needs from companies. Open a post to see the HR contact and send an enquiry."
      />
      <RequirementBrowse items={items} initial={sp} />
    </div>
  );
}
