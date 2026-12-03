"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, LayoutDashboard, LogOut, UserRound } from "lucide-react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { Viewer } from "./viewer-types";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function Avatar({ viewer, size = 36 }: { viewer: Pick<Viewer, "name" | "avatarUrl">; size?: number }) {
  if (viewer.avatarUrl) {
    return (
      // Google profile photos are served from googleusercontent.com; a plain img avoids remote-pattern config
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={viewer.avatarUrl}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className="shrink-0 rounded-full object-cover ring-2 ring-white"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white ring-2 ring-white"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {initials(viewer.name) || <UserRound size={size / 2} />}
    </span>
  );
}

const ROLE_LABEL = { company: "Company", contractor: "Contractor", admin: "Admin" } as const;

/** Signed-in user's name + photo; opens a menu with dashboard, profile and log out. */
export function UserMenu({ viewer, compact = false }: { viewer: Viewer; compact?: boolean }) {
  const [signingOut, setSigningOut] = useState(false);
  const firstName = viewer.name.split(" ")[0];

  async function logout() {
    setSigningOut(true);
    try {
      await createClient().auth.signOut();
    } finally {
      // Hard navigation so middleware and server components see the cleared session
      window.location.href = viewer.role === "admin" ? "/admin/login" : "/login";
    }
  }

  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger
        className={cn(
          "group inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-stone-200 bg-white py-1 pl-1 pr-3 text-sm font-semibold text-ink shadow-sm transition-colors hover:border-stone-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
          compact && "pr-2",
        )}
        aria-label={`Account menu for ${viewer.name}`}
      >
        <Avatar viewer={viewer} size={34} />
        <span className={cn("max-w-[140px] truncate", compact && "hidden sm:inline")}>{firstName}</span>
        <ChevronDown size={16} aria-hidden="true" className="text-ink-mute transition-transform group-data-[state=open]:rotate-180" />
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align="end"
          sideOffset={8}
          className="z-50 w-72 rounded-3xl border border-stone-200 bg-white p-2 shadow-[0_24px_60px_-20px_rgba(22,25,29,0.35)]"
        >
          <div className="flex items-center gap-3 rounded-2xl bg-paper p-3">
            <Avatar viewer={viewer} size={42} />
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">{viewer.name}</p>
              {viewer.email && <p className="truncate text-xs text-ink-mute">{viewer.email}</p>}
              {viewer.role && (
                <span className="mt-1 inline-flex rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                  {ROLE_LABEL[viewer.role]}
                </span>
              )}
            </div>
          </div>
          <div className="mt-1.5 space-y-0.5">
            <DropdownMenuPrimitive.Item asChild>
              <Link
                href={viewer.dashboardHref}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-3 text-sm font-medium text-ink outline-none data-[highlighted]:bg-brand-50"
              >
                <LayoutDashboard size={18} aria-hidden="true" className="text-ink-mute" />
                {viewer.role ? "Go to dashboard" : "Finish setup"}
              </Link>
            </DropdownMenuPrimitive.Item>
            {viewer.profileHref && (
              <DropdownMenuPrimitive.Item asChild>
                <Link
                  href={viewer.profileHref}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-3 text-sm font-medium text-ink outline-none data-[highlighted]:bg-brand-50"
                >
                  <UserRound size={18} aria-hidden="true" className="text-ink-mute" />
                  {viewer.role === "company" ? "Company profile" : "Business profile"}
                </Link>
              </DropdownMenuPrimitive.Item>
            )}
            <DropdownMenuPrimitive.Separator className="mx-2 my-1.5 h-px bg-stone-100" />
            <DropdownMenuPrimitive.Item
              onSelect={(e) => {
                e.preventDefault();
                logout();
              }}
              disabled={signingOut}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-3 text-sm font-medium text-red-700 outline-none data-[highlighted]:bg-red-50 data-[disabled]:opacity-50"
            >
              <LogOut size={18} aria-hidden="true" />
              {signingOut ? "Signing out…" : "Log out"}
            </DropdownMenuPrimitive.Item>
          </div>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}
