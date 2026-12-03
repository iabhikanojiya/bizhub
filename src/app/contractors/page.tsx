import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { ContractorBrowse } from "@/components/listing/browse";
import { listContractors } from "@/lib/data/marketplace";

export const metadata = {
  title: "Find contractors",
  description: "Browse manpower and service contractors by service, city and capacity.",
};

export default async function ContractorsPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; category?: string; location?: string }>;
}) {
  const [items, sp] = await Promise.all([listContractors(), searchParams]);
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <ContractorBrowse
          items={items}
          initial={sp}
          hero={{
            eyebrow: "For companies",
            title: "Find contractors ready to work",
            description: "Manpower suppliers and service firms with real capacity. Filter by service and city, then call or send an enquiry.",
            image: { src: "/images/crew-warehouse.jpg", alt: "Contractor crew loading cartons in a warehouse" },
          }}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
