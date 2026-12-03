"use client";

import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton({ variant = "ghost" }: { variant?: "ghost" | "pill" | "button" }) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      // Use hard navigation to ensure server components and middleware see cleared cookies
      // Admin should go to /admin/login, others to /login
      const isAdmin = pathname?.startsWith("/admin");
      window.location.href = isAdmin ? "/admin/login" : "/login";
    } catch {
      // Fallback
      const isAdmin = pathname?.startsWith("/admin");
      router.push(isAdmin ? "/admin/login" : "/login");
    } finally {
      setLoading(false);
    }
  }

  if (variant === "ghost") {
    return (
      <button
        onClick={handleLogout}
        disabled={loading}
        className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 text-[15px] font-medium text-ink-mute transition-colors hover:bg-paper hover:text-ink disabled:opacity-50"
      >
        <LogOut size={17} aria-hidden="true" />
        {loading ? "Signing out…" : "Log out"}
      </button>
    );
  }

  if (variant === "pill") {
    return (
      <button
        onClick={handleLogout}
        disabled={loading}
        className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-stone-200 bg-white px-4 text-sm font-medium text-ink-soft transition-colors hover:border-stone-300 hover:text-ink disabled:opacity-50"
      >
        <LogOut size={16} aria-hidden="true" />
        {loading ? "Signing out…" : "Log out"}
      </button>
    );
  }

  return (
    <Button variant="outline" size="sm" onClick={handleLogout} disabled={loading} className="gap-2">
      <LogOut size={16} aria-hidden="true" />
      {loading ? "Signing out…" : "Log out"}
    </Button>
  );
}
