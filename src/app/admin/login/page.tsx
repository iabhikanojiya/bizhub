"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, Lock, ShieldCheck } from "lucide-react";
import { SiteHeaderView as SiteHeader } from "@/components/layout/site-header";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Field } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password || password.length < 6) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (signInError) {
        // Do not expose raw details; map common cases
        const msg = signInError.message.toLowerCase();
        if (msg.includes("invalid login") || msg.includes("invalid credentials")) {
          setError("Invalid email or password.");
        } else if (msg.includes("email not confirmed")) {
          setError("Please confirm your email before signing in.");
        } else {
          setError("We couldn't sign you in. Please try again.");
        }
        return;
      }

      if (!data.user) {
        setError("Something went wrong. Please try again.");
        return;
      }

      // Verify admin role from profiles (source of truth)
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      const role = (profile as { role: string } | null)?.role;

      if (profileError || role !== "admin") {
        // Not an admin — immediately sign out and stay on admin/login
        await supabase.auth.signOut();
        setError("You do not have admin access.");
        return;
      }

      // Success — hard navigation so middleware/server see fresh session
      window.location.href = "/admin";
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
            <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight text-ink">Admin sign in</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-mute">
              Sign in with your administrator email and password to access the BizHub admin console.
            </p>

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

              <Field label="Password" required>
                <span className="relative block">
                  <Lock size={16} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-mute" />
                  <PasswordInput
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-11"
                    autoComplete="current-password"
                    required
                    disabled={loading}
                  />
                </span>
              </Field>

              <div className="flex items-center justify-between">
                <Link href="/admin/forgot-password" className="text-sm font-semibold text-brand-700 hover:underline">
                  Forgot password?
                </Link>
              </div>

              <Button type="submit" variant="accent" size="lg" className="w-full" disabled={loading}>
                {loading ? "Signing in…" : "Sign in"}
              </Button>
            </form>

            <p className="mt-6 text-center text-xs leading-relaxed text-ink-mute">
              This area is restricted to BizHub administrators. Company and Contractor accounts should use{" "}
              <Link href="/login" className="font-semibold text-brand-700 hover:underline">
                Google sign-in
              </Link>
              .
            </p>
          </div>

          <p className="mt-4 text-center text-[13px] text-ink-mute">
            <Link href="/" className="font-semibold text-brand-700 hover:underline">
              ← Back to site
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
