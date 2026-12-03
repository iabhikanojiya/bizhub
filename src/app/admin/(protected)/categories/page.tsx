"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { friendlyError } from "@/lib/errors";

type DbCategory = { id: string; name: string; slug: string; is_active: boolean };

export default function AdminCategoriesPage() {
  const supabase = createClient();
  const [cats, setCats] = useState<DbCategory[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.from("categories").select("id, name, slug, is_active").eq("is_active", true).order("sort_order").then(({ data }) => {
      if (data) setCats(data as DbCategory[]);
    });
  }, [supabase]);

  async function addCategory() {
    const clean = name.trim();
    if (!clean || clean.length < 2) {
      toast.error("Enter a category name (at least 2 chars)");
      return;
    }
    const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    setLoading(true);
    const { data, error } = await supabase.from("categories").insert({ name: clean, slug, is_active: true }).select().single();
    setLoading(false);
    if (error) {
      toast.error(error.message.includes("duplicate") ? "Category already exists" : friendlyError(error));
      return;
    }
    if (data) {
      setCats((prev) => [...prev, data as DbCategory]);
      setName("");
      toast.success("Category created");
    }
  }

  const display = cats.length > 0 ? cats : CATEGORIES.map((c) => ({ id: c.id, name: c.label, slug: c.id, is_active: true } as DbCategory));

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[40px] sm:leading-[1.08]">Service categories</h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft">Taxonomy used across requirements and contractor services. Admin can create and manage categories.</p>
        </div>
        <div className="flex gap-2">
          <Input placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} className="h-9 w-48" />
          <Button onClick={addCategory} disabled={loading}><Plus className="h-4 w-4" /> {loading ? "Adding…" : "Add"}</Button>
        </div>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {display.map((c) => (
          <Card key={c.id}>
            <CardHeader><CardTitle className="text-[15px]">{c.name}</CardTitle><CardDescription>/{c.slug}</CardDescription></CardHeader>
            <CardContent><Badge>{c.is_active ? "Active" : "Inactive"}</Badge></CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
