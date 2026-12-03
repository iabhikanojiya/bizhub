import { notFound, redirect } from "next/navigation";
import { ThreadView } from "@/components/workspace/thread-view";
import { getMyBusiness } from "@/lib/business";
import { getThread } from "@/lib/data/workspace";
import { isUuid } from "@/lib/data/marketplace";
import { markEnquiryRead } from "@/lib/actions/thread";

export const metadata = { title: "Enquiry" };

export default async function ContractorEnquiryThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const me = await getMyBusiness();
  if (me.kind !== "contractor") redirect("/login");
  const thread = await getThread(id, { userId: me.userId, side: "contractor" });
  if (!thread) notFound();
  // Opening the conversation clears its notifications
  await markEnquiryRead(id);
  return <ThreadView thread={thread} backHref="/contractor/enquiries" />;
}
