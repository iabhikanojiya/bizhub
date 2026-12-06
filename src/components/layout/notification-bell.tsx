"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { BadgeCheck, Bell, CheckCheck, Inbox, MessageSquare, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { markNotificationsRead } from "@/lib/actions/thread";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Viewer } from "./viewer-types";
import { LogoLoader } from "@/components/ui/logo-loader";

type Note = {
  id: string;
  type: string;
  title: string;
  message: string | null;
  entity_type: string | null;
  entity_id: string | null;
  is_read: boolean;
  created_at: string;
};

function hrefFor(n: Note, role: Viewer["role"]): string {
  const base = role === "company" ? "/company" : role === "contractor" ? "/contractor" : role === "admin" ? "/admin" : "/";
  if (n.entity_type === "enquiry" && n.entity_id) return `${base}/enquiries/${n.entity_id}`;
  // Admin alerts: claim requests and used claim links
  if (role === "admin" && n.entity_type === "profile_claim") return "/admin/claims";
  if (role === "admin" && n.entity_type === "company") return "/admin/companies";
  if (role === "admin" && n.entity_type === "contractor") return "/admin/contractors";
  // "N enquiries are waiting for you" after claiming a listing
  if (n.type === "new_enquiry" && (n.entity_type === "company" || n.entity_type === "contractor")) return `${base}/enquiries`;
  if (n.entity_type === "company" || n.entity_type === "contractor") return `${base}#verification`;
  return base;
}

function iconFor(type: string) {
  if (type === "new_enquiry") return <Inbox size={17} />;
  if (type === "enquiry_reply") return <MessageSquare size={17} />;
  if (type === "enquiry_status") return <RefreshCw size={17} />;
  if (type === "profile_verified") return <BadgeCheck size={17} />;
  return <ShieldAlert size={17} />;
}

/** Bell with unread count; updates live via Supabase Realtime. */
export function NotificationBell({ viewer }: { viewer: Viewer }) {
  const router = useRouter();
  const pathname = usePathname();
  const [unread, setUnread] = useState(viewer.unread);
  const [items, setItems] = useState<Note[] | null>(null);
  const [loading, setLoading] = useState(false);

  const refreshCount = useCallback(async () => {
    const { count } = await createClient()
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", viewer.id)
      .eq("is_read", false);
    setUnread(count ?? 0);
  }, [viewer.id]);

  // Re-count after navigation (e.g. opening a thread marks it read)
  useEffect(() => {
    void Promise.resolve().then(refreshCount);
  }, [pathname, refreshCount]);

  // Live: new notifications for this user
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      // Unique name per subscription: the browser client is shared, and two bells (header +
      // dashboard) or a dev-mode remount would otherwise reuse an already-subscribed channel.
      .channel(`notifications-${viewer.id}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${viewer.id}` },
        (payload) => {
          const n = payload.new as Note;
          setUnread((c) => c + 1);
          setItems((prev) => (prev ? [n, ...prev].slice(0, 15) : prev));
          toast(n.title, { description: n.message ?? undefined, action: { label: "Open", onClick: () => router.push(hrefFor(n, viewer.role)) } });
          router.refresh();
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [viewer.id, viewer.role, router]);

  async function load() {
    setLoading(true);
    const { data } = await createClient()
      .from("notifications")
      .select("id, type, title, message, entity_type, entity_id, is_read, created_at")
      .eq("user_id", viewer.id)
      .order("created_at", { ascending: false })
      .limit(15);
    setItems((data ?? []) as Note[]);
    setLoading(false);
  }

  async function open(n: Note) {
    if (!n.is_read) {
      setItems((prev) => prev?.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)) ?? prev);
      setUnread((c) => Math.max(0, c - 1));
      await markNotificationsRead([n.id]);
    }
    router.push(hrefFor(n, viewer.role));
  }

  async function markAll() {
    setItems((prev) => prev?.map((x) => ({ ...x, is_read: true })) ?? prev);
    setUnread(0);
    await markNotificationsRead("all");
    router.refresh();
  }

  return (
    <DropdownMenuPrimitive.Root onOpenChange={(o) => o && void load()}>
      <DropdownMenuPrimitive.Trigger
        className="relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-ink-soft shadow-sm transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      >
        <Bell size={19} aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-600 px-1 text-[11px] font-bold leading-none text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align="end"
          sideOffset={8}
          className="z-50 w-[min(92vw,380px)] rounded-3xl border border-stone-200 bg-white p-2 shadow-[0_24px_60px_-20px_rgba(22,25,29,0.35)]"
        >
          <div className="flex items-center justify-between px-3 py-2">
            <p className="font-display text-base font-semibold text-ink">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={() => void markAll()} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                <CheckCheck size={14} aria-hidden="true" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {loading && !items ? (
              <div className="flex justify-center px-3 py-6"><LogoLoader size="sm" /></div>
            ) : !items?.length ? (
              <p className="px-3 py-8 text-center text-sm text-ink-mute">You&apos;re all caught up.</p>
            ) : (
              items.map((n) => (
                <DropdownMenuPrimitive.Item
                  key={n.id}
                  onSelect={() => void open(n)}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-2xl p-3 outline-none data-[highlighted]:bg-paper",
                    !n.is_read && "bg-brand-50/60",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                      n.type === "profile_verified" ? "bg-moss-100 text-moss-800" : n.type === "system" ? "bg-amber-50 text-amber-800" : "bg-brand-50 text-brand-700",
                    )}
                    aria-hidden="true"
                  >
                    {iconFor(n.type)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-sm leading-snug text-ink", !n.is_read && "font-semibold")}>{n.title}</span>
                    {n.message && <span className="mt-0.5 line-clamp-2 block text-[13px] text-ink-mute">{n.message}</span>}
                    <span className="mt-1 block text-xs text-ink-mute">{timeAgo(n.created_at)}</span>
                  </span>
                  {!n.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-label="Unread" />}
                </DropdownMenuPrimitive.Item>
              ))
            )}
          </div>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}
