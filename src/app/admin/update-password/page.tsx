"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { SiteHeaderView as SiteHeader } from "@/components/layout/site-header";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function AdminUpdatePasswordPage() {
  const supabase = createClient();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!password || password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("same password")) {
          setError("Please choose a different password.");
        } else if (msg.includes("weak") || msg.includes("short")) {
          setError("Password is too weak. Use at least 6 characters.");
        } else {
          setError("We couldn't update your password. Please try again or request a new reset link.");
        }
        return;
      }
      setSuccess(true);
      setTimeout(() => {
        router.push("/admin/login");
      }, 1500);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="mx-auto flex min-h-[calc(100vh-120px)] w-[calc(100%-32px)] max-w-7xl items-center justify-center py-10 sm:w-[calc(100%-48px)] sm:py-16">
        <div className="w-full max-w-md">
          <div className="rounded-[32px] border border-stone-200 bg-white p-6 shadow-[0_24px_60px_-24px_rgba(22,25,29,0.25)] sm:p-10">
            <div className="flex items-center justify-between gap-3">
              <Logo compact />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">
                <ShieldCheck size={14} aria-hidden="true" /> Admin
              </span>
            </div>
            <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight text-ink">Set new password</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-mute">
              Choose a strong password for your admin account. You&apos;ll be redirected to sign in.
            </p>

            {success ? (
              <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm font-medium text-emerald-800" role="alert">
                Password updated. Redirecting to sign in…
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                {error && (
                  <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
                    {error}
                  </div>
                )}
                <Field label="New password" required>
                  <span className="relative block">
                    <Lock size={16} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-mute" />
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-11"
                      autoComplete="new-password"
                      required
                      disabled={loading}
                    />
                  </span>
                </Field>
                <Field label="Confirm password" required>
                  <span className="relative block">
                    <Lock size={16} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-mute" />
                    <Input
                      type="password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="••••••••"
                      className="pl-11"
                      autoComplete="new-password"
                      required
                      disabled={loading}
                    />
                  </span>
                </Field>
                <Button type="submit" variant="accent" size="lg" className="w-full" disabled={loading}>
                  {loading ? "Updating…" : "Update password"}
                </Button>
              </form>
            )}

            <div className="mt-6 text-center">
              <Link href="/admin/login" className="text-sm font-semibold text-brand-700 hover:underline">
                Back to sign in
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
