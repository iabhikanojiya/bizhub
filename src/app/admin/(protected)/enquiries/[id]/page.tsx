import { notFound } from "next/navigation";
import { ThreadView } from "@/components/workspace/thread-view";
import { requireRole } from "@/lib/supabase/auth";
import { getThread } from "@/lib/data/workspace";
import { isUuid } from "@/lib/data/marketplace";

export const metadata = { title: "Enquiry" };

export default async function AdminEnquiryThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { user } = await requireRole("admin");
  const thread = await getThread(id, { userId: user.id, side: null });
  if (!thread) notFound();
  return <ThreadView thread={thread} backHref="/admin/enquiries" readOnly />;
}
