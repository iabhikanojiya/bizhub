import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-parts";
import { EnquiryInbox } from "@/components/workspace/enquiry-inbox";
import { getMyBusiness } from "@/lib/business";
import { listInbox } from "@/lib/data/workspace";

export const metadata = { title: "Enquiries" };

export default async function ContractorEnquiriesPage() {
  const me = await getMyBusiness();
  if (me.kind !== "contractor") redirect("/login");
  if (!me.contractor) redirect("/onboarding");
  const items = await listInbox({ side: "contractor", entityId: me.contractor.id, userId: me.userId });

  return (
    <div>
      <PageHeader
        eyebrow="Inbox"
        title="Enquiries"
        description="Enquiries you sent to companies, and companies who contacted you. Update the status as you follow up."
      />
      <EnquiryInbox
        basePath="/contractor/enquiries"
        items={items}
        emptyTitle="No enquiries yet"
        emptyHint="Find a job post that fits your services and send an enquiry with your capacity and rates."
        emptyAction={
          <Button variant="accent" asChild>
            <Link href="/contractor/opportunities">Find opportunities</Link>
          </Button>
        }
      />
    </div>
  );
}
