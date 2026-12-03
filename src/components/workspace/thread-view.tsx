"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Lock, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EnquiryStatusBadge } from "@/components/badges";
import { StatusControl } from "@/components/workspace/enquiry-inbox";
import { createClient } from "@/lib/supabase/client";
import { sendReply } from "@/lib/actions/thread";
import { cn } from "@/lib/utils";
import type { Thread } from "@/lib/data/workspace";

function when(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
    : d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function ThreadView({ thread, backHref, readOnly = false }: { thread: Thread; backHref: string; readOnly?: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);
  const closed = thread.status === "closed";
  const other = thread.viewerSide === "company" ? thread.contractor : thread.viewerSide === "contractor" ? thread.company : null;
  const otherHref = other ? (thread.viewerSide === "company" ? `/contractors/${other.id}` : `/companies/${other.id}`) : null;

  // Keep the newest message in view
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [thread.messages.length]);

  // Live updates: refresh when the other side replies
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      // Unique per subscription so a remount never reuses an already-subscribed channel.
      .channel(`enquiry-${thread.id}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "enquiry_messages", filter: `enquiry_id=eq.${thread.id}` }, () =>
        router.refresh(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [thread.id, router]);

  function send() {
    const body = text.trim();
    if (!body) return;
    setError(null);
    start(async () => {
      const res = await sendReply(thread.id, body);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setText("");
      router.refresh();
    });
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col">
      {/* Header */}
      <div className="rounded-t-[28px] border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <Link href={backHref} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-mute hover:text-ink">
          <ArrowLeft size={16} aria-hidden="true" /> All enquiries
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold leading-tight tracking-tight text-ink">
              {thread.requirement ? (
                <Link href={`/requirements/${thread.requirement.id}`} className="hover:text-brand-700">
                  {thread.requirement.title}
                </Link>
              ) : (
                "Direct enquiry"
              )}
            </h1>
            <p className="mt-1 text-sm text-ink-mute">
              {other ? (
                <>
                  With{" "}
                  {otherHref ? (
                    <Link href={otherHref} className="font-semibold text-ink underline-offset-2 hover:underline">
                      {other.name}
                    </Link>
                  ) : (
                    <span className="font-semibold text-ink">{other.name}</span>
                  )}
                </>
              ) : (
                <>
                  <span className="font-semibold text-ink">{thread.company?.name}</span> ↔{" "}
                  <span className="font-semibold text-ink">{thread.contractor?.name}</span>
                </>
              )}
            </p>
          </div>
          {readOnly ? <EnquiryStatusBadge status={thread.status} /> : <StatusControl item={{ id: thread.id, status: thread.status }} />}
        </div>
      </div>

      {/* Messages */}
      <ol className="space-y-4 border-x border-stone-200 bg-paper p-4 sm:p-6" aria-label="Conversation">
        {thread.messages.map((m, i) => (
          <li key={m.id} className={cn("flex flex-col", m.mine ? "items-end" : "items-start")}>
            <span className="mb-1 px-1 text-xs text-ink-mute">
              {m.mine ? "You" : m.senderName} · <time dateTime={m.createdAt}>{when(m.createdAt)}</time>
              {i === 0 && " · original enquiry"}
            </span>
            <p
              className={cn(
                "max-w-[85%] whitespace-pre-line rounded-3xl px-4 py-3 text-[15px] leading-relaxed shadow-sm sm:max-w-[75%]",
                m.mine ? "rounded-br-lg bg-brand-600 text-white" : "rounded-bl-lg border border-stone-200 bg-white text-ink",
              )}
            >
              {m.body}
            </p>
          </li>
        ))}
        <div ref={endRef} />
      </ol>

      {/* Composer */}
      <div className="rounded-b-[28px] border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
        {readOnly ? (
          <p className="flex items-center gap-2 text-sm text-ink-mute">
            <Lock size={15} aria-hidden="true" /> Admin view — read only.
          </p>
        ) : closed ? (
          <p className="flex items-center gap-2 text-sm text-ink-mute">
            <Lock size={15} aria-hidden="true" /> This enquiry is closed. Change the status above to reopen it and reply.
          </p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <label htmlFor="reply" className="sr-only">
              Your reply
            </label>
            <div className="flex items-end gap-2">
              <textarea
                id="reply"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={2}
                maxLength={2000}
                placeholder={other ? `Reply to ${other.name}…` : "Write a reply…"}
                className="min-h-[52px] flex-1 resize-y rounded-2xl border border-stone-200 bg-paper px-4 py-3 text-[15px] leading-relaxed text-ink placeholder:text-ink-mute/70 focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/15"
              />
              <Button type="submit" variant="accent" size="icon" className="h-[52px] w-[52px] shrink-0" disabled={pending || !text.trim()} aria-label="Send reply">
                {pending ? <Loader2 className="animate-spin" /> : <SendHorizontal />}
              </Button>
            </div>
            <p className="mt-2 flex justify-between gap-3 text-xs text-ink-mute">
              <span>{error ? <span className="font-medium text-red-700" role="alert">{error}</span> : "Ctrl/⌘ + Enter to send"}</span>
              <span>{text.length}/2000</span>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
