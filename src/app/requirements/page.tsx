import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { RequirementBrowse } from "@/components/listing/browse";
import { listOpenRequirements } from "@/lib/data/marketplace";

export const metadata = {
  title: "Opportunities",
  description: "Live manpower and service requirements from plants and warehouses.",
};

export default async function RequirementsPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; category?: string; location?: string }>;
}) {
  const [items, sp] = await Promise.all([listOpenRequirements(), searchParams]);
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <RequirementBrowse
          items={items}
          initial={sp}
          hero={{
            eyebrow: "Opportunities",
            title: "Companies looking for contractors",
            description: "Live manpower needs from plants and warehouses. Open a post, check the scope, and contact the HR directly — no bidding.",
            image: { src: "/images/yard-containers.jpg", alt: "Container yard at a logistics hub" },
          }}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
