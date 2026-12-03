"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ShieldCheck, ArrowLeft } from "lucide-react";
import { SiteHeaderView as SiteHeader } from "@/components/layout/site-header";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function AdminForgotPasswordPage() {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      const origin = window.location.origin;
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${origin}/admin/update-password`,
      });
      if (error) {
        // Do not leak whether email exists — show generic success or mapped error
        const msg = error.message.toLowerCase();
        if (msg.includes("rate limit") || msg.includes("too many")) {
          setError("Too many attempts. Please wait and try again.");
        } else {
          setError("We couldn't send the reset link. Please try again.");
        }
        return;
      }
      setSent(true);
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
            <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight text-ink">Forgot password</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-mute">
              Enter your admin email and we&apos;ll send a password reset link.
            </p>

            {sent ? (
              <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm font-medium text-emerald-800" role="alert">
                If an account exists for {email.trim()}, you&apos;ll receive a reset link at that address. Check your inbox and follow the link to set a new password.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                {error && (
                  <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
                    {error}
                  </div>
                )}
                <Field label="Email" required>
                  <span className="relative block">
                    <Mail size={16} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-mute" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@workbridge.example"
                      className="pl-11"
                      autoComplete="email"
                      required
                      disabled={loading}
                    />
                  </span>
                </Field>
                <Button type="submit" variant="accent" size="lg" className="w-full" disabled={loading}>
                  {loading ? "Sending…" : "Send reset link"}
                </Button>
              </form>
            )}

            <div className="mt-6 flex items-center justify-between">
              <Link href="/admin/login" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                <ArrowLeft size={14} aria-hidden="true" /> Back to sign in
              </Link>
              <Link href="/login" className="text-sm font-semibold text-ink-mute hover:text-ink">
                User sign-in
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
