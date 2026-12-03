import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-parts";
import { EnquiryInbox } from "@/components/workspace/enquiry-inbox";
import { getMyBusiness } from "@/lib/business";
import { listInbox } from "@/lib/data/workspace";

export const metadata = { title: "Enquiries" };

export default async function CompanyEnquiriesPage() {
  const me = await getMyBusiness();
  if (me.kind !== "company") redirect("/login");
  if (!me.company) redirect("/onboarding");
  const items = await listInbox({ side: "company", entityId: me.company.id, userId: me.userId });

  return (
    <div>
      <PageHeader
        eyebrow="Inbox"
        title="Enquiries"
        description="Contractors who contacted you about your requirements, and enquiries you sent. Update the status as you follow up."
      />
      <EnquiryInbox
        basePath="/company/enquiries"
        items={items}
        emptyTitle="No enquiries yet"
        emptyHint="When contractors respond to your requirements, their messages appear here. Post a requirement to start receiving them."
        emptyAction={
          <Button variant="accent" asChild>
            <Link href="/company/requirements/new">Post requirement</Link>
          </Button>
        }
      />
    </div>
  );
}
