import { PageHeader } from "@/components/layout/page-parts";
import { ContractorBrowse } from "@/components/listing/browse";
import { listContractors } from "@/lib/data/marketplace";

export const metadata = { title: "Find contractors" };

export default async function CompanyContractorsPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; category?: string; location?: string }>;
}) {
  const [items, sp] = await Promise.all([listContractors(), searchParams]);
  return (
    <div>
      <PageHeader
        eyebrow="Find contractors"
        title="Contractors ready to work"
        description="Filter by service and city. Open a profile to see capacity, call the contractor or send an enquiry."
      />
      <ContractorBrowse items={items} initial={sp} />
    </div>
  );
}
