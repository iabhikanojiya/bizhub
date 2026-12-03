import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { CompanyBrowse } from "@/components/listing/browse";
import { listCompanies } from "@/lib/data/marketplace";

export const metadata = {
  title: "Find companies",
  description: "Discover plants, warehouses and industrial businesses that hire contractors.",
};

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ query?: string; location?: string }> }) {
  const [items, sp] = await Promise.all([listCompanies(), searchParams]);
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <CompanyBrowse
          items={items}
          initial={sp}
          hero={{
            eyebrow: "For contractors",
            title: "Companies that hire contractors",
            description: "Manufacturing units, warehouses and industrial businesses on WorkBridge. See who is hiring now and introduce your services.",
            image: { src: "/images/hero-factory.jpg", alt: "Factory floor with production lines" },
          }}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
