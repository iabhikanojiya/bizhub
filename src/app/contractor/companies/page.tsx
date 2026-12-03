import { PageHeader } from "@/components/layout/page-parts";
import { CompanyBrowse } from "@/components/listing/browse";
import { listCompanies } from "@/lib/data/marketplace";

export const metadata = { title: "Find companies" };

export default async function ContractorCompaniesPage({ searchParams }: { searchParams: Promise<{ query?: string; location?: string }> }) {
  const [items, sp] = await Promise.all([listCompanies(), searchParams]);
  return (
    <div>
      <PageHeader
        eyebrow="Find companies"
        title="Companies that hire contractors"
        description="See who is hiring now, then introduce your services with an enquiry."
      />
      <CompanyBrowse items={items} initial={sp} />
    </div>
  );
}
