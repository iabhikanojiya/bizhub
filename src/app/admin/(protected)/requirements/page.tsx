"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { RequirementStatusBadge } from "@/components/badges";
import { EmptyState } from "@/components/ui/states";
import { FileText } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CATEGORIES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import type { RequirementStatus } from "@/types";
import { friendlyError } from "@/lib/errors";
import { LogoLoader } from "@/components/ui/logo-loader";

type ReqRow = {
  id: string;
  title: string;
  description: string | null;
  company_id: string;
  category_id: string | null;
  location_text: string | null;
  quantity: number | null;
  duration: string | null;
  start_date: string | null;
  status: RequirementStatus;
  source: string;
  created_at: string;
  companies?: { name: string } | null;
};

export default function AdminRequirementsPage() {
  const supabase = createClient();
  const [rows, setRows] = useState<ReqRow[]>([]);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ReqRow | null>(null);
  const [viewRow, setViewRow] = useState<ReqRow | null>(null);
  const [deleteRow, setDeleteRow] = useState<ReqRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [locationText, setLocationText] = useState("");
  const [quantity, setQuantity] = useState("5");
  const [duration, setDuration] = useState("");
  const [startDate, setStartDate] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<RequirementStatus>("draft");

  async function fetchRows() {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from("requirements")
      .select("*, companies(name)")
      .order("created_at", { ascending: false });
    if (error) {
      setError(friendlyError(error, "Couldn\'t load this page. Please retry."));
      toast.error(friendlyError(error));
    } else {
      setRows((data as any) ?? []);
    }
    setLoading(false);
  }

  async function fetchCompanies() {
    const { data } = await supabase.from("companies").select("id, name").eq("status", "active").order("name").limit(100);
    if (data) setCompanies(data as any);
  }

  useEffect(() => {
    fetchRows();
    fetchCompanies();
  }, []);

  function openAdd() {
    setEditing(null);
    setTitle(""); setCompanyId(companies[0]?.id ?? ""); setCategoryId(""); setLocationText(""); setQuantity("5"); setDuration(""); setStartDate(""); setDescription(""); setStatus("draft");
    setDialogOpen(true);
  }

  function openEdit(row: ReqRow) {
    setEditing(row);
    setTitle(row.title ?? "");
    setCompanyId(row.company_id ?? "");
    setCategoryId(row.category_id ?? "");
    setLocationText(row.location_text ?? "");
    setQuantity(String(row.quantity ?? 5));
    setDuration(row.duration ?? "");
    setStartDate(row.start_date ?? "");
    setDescription(row.description ?? "");
    setStatus(row.status as RequirementStatus);
    setDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || title.trim().length < 8) {
      toast.error("Title must be at least 8 characters");
      return;
    }
    if (!companyId) {
      toast.error("Select a company");
      return;
    }
    if (!description.trim() || description.trim().length < 30) {
      toast.error("Description must be at least 30 characters");
      return;
    }
    setSaving(true);
    try {
      const payload: any = {
        title: title.trim(),
        description: description.trim(),
        company_id: companyId,
        category_id: categoryId || null,
        location_text: locationText || null,
        quantity: quantity ? parseInt(quantity, 10) : null,
        duration: duration || null,
        start_date: startDate || null,
        status,
        source: "admin",
        published_at: status === "published" ? new Date().toISOString() : null,
      };
      let error;
      if (editing) {
        const { error: e } = await supabase.from("requirements").update(payload).eq("id", editing.id);
        error = e ?? undefined;
      } else {
        const { error: e } = await supabase.from("requirements").insert(payload).select();
        error = e ?? undefined;
      }
      if (error) throw error;
      toast.success(editing ? "Requirement updated" : "Requirement created");
      setDialogOpen(false);
      fetchRows();
    } catch (err: any) {
      toast.error(friendlyError(err, "Couldn't save. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteRow) return;
    const { error } = await supabase.from("requirements").delete().eq("id", deleteRow.id);
    if (error) {
      toast.error(friendlyError(error));
      return;
    }
    toast.success("Requirement deleted");
    setDeleteRow(null);
    fetchRows();
  }

  const groups: { key: string; label: string; match: (s: RequirementStatus) => boolean }[] = [
    { key: "all", label: `All (${rows.length})`, match: () => true },
    { key: "published", label: "Published", match: (s) => s === "published" },
    { key: "draft", label: "Drafts", match: (s) => s === "draft" },
    { key: "closed", label: "Closed / Expired", match: (s) => s === "closed" || s === "expired" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[40px] sm:leading-[1.08]">Requirements</h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft">Publish requirements on behalf of companies (source: admin).</p>
        </div>
        <Button variant="accent" size="lg" onClick={openAdd}><Plus /> Create requirement</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><LogoLoader label="Loading…" showLabel /></div>
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error} <button onClick={fetchRows} className="ml-2 font-semibold underline">Retry</button></div>
      ) : (
        <Tabs defaultValue="all" className="mt-4">
          <TabsList>{groups.map((g) => <TabsTrigger key={g.key} value={g.key}>{g.label}</TabsTrigger>)}</TabsList>
          {groups.map((g) => {
            const list = rows.filter((r) => g.match(r.status as RequirementStatus));
            return (
              <TabsContent key={g.key} value={g.key}>
                {list.length === 0 ? (
                  <EmptyState icon={<FileText className="h-6 w-6" />} title="Nothing here" description="Requirements in this state will appear here." />
                ) : (
                  <div className="space-y-2">
                    {list.map((r) => (
                      <Card key={r.id}>
                        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                          <div className="min-w-0">
                            <p className="font-medium">{r.title}</p>
                            <p className="text-xs text-ink-mute">{(r as any).companies?.name ?? r.company_id.slice(0, 8)} · {r.location_text ?? "—"} · {r.quantity ?? "—"} workers</p>
                            {r.source === "admin" && <Badge variant="admin" className="mt-1">Posted by admin</Badge>}
                          </div>
                          <div className="flex items-center gap-1">
                            <RequirementStatusBadge status={r.status as any} />
                            <Button variant="ghost" size="sm" aria-label="View requirement" title="View" onClick={() => setViewRow(r)}><Eye className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="sm" aria-label="Edit requirement" title="Edit" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="sm" aria-label="Delete requirement" title="Delete" onClick={() => setDeleteRow(r)}><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit requirement" : "Create requirement"}</DialogTitle>
            <DialogDescription>All fields marked * are required. Company is required.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold">Company *</label>
              <Select value={companyId} onValueChange={setCompanyId}>
                <SelectTrigger><span>{companies.find((c) => c.id === companyId)?.name ?? "Select company"}</span></SelectTrigger>
                <SelectContent>{companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold">Title *</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Packing helpers for snacks unit" required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold">Category</label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger><span>{CATEGORIES.find((c) => c.id === categoryId)?.label ?? "Select category"}</span></SelectTrigger>
                  <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold">Location</label>
                <Input value={locationText} onChange={(e) => setLocationText(e.target.value)} placeholder="e.g. Ahmedabad" />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold">Description *</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} placeholder="Describe the work, shifts, compliance..." className="flex min-h-[110px] w-full rounded-md border border-stone-300 bg-white px-3.5 py-2.5 text-[15px] leading-relaxed placeholder:text-stone-400" required />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5"><label className="text-sm font-semibold">Workers</label><Input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} min={1} /></div>
              <div className="space-y-1.5"><label className="text-sm font-semibold">Duration</label><Input value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="e.g. 6–12 months" /></div>
              <div className="space-y-1.5"><label className="text-sm font-semibold">Start date</label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold">Status</label>
              <Select value={status} onValueChange={(v) => setStatus(v as RequirementStatus)}>
                <SelectTrigger><span>{status}</span></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">draft</SelectItem>
                  <SelectItem value="published">published</SelectItem>
                  <SelectItem value="closed">closed</SelectItem>
                  <SelectItem value="expired">expired</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Update" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewRow} onOpenChange={(o) => !o && setViewRow(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{viewRow?.title}</DialogTitle>
            <DialogDescription>Requirement details</DialogDescription>
          </DialogHeader>
          {viewRow && (
            <div className="space-y-3 text-sm">
              <p><span className="font-semibold">Company:</span> {(viewRow as any).companies?.name ?? viewRow.company_id}</p>
              <p><span className="font-semibold">Location:</span> {viewRow.location_text ?? "—"}</p>
              <p><span className="font-semibold">Workers:</span> {viewRow.quantity ?? "—"}</p>
              <p><span className="font-semibold">Duration:</span> {viewRow.duration ?? "—"}</p>
              <p><span className="font-semibold">Start:</span> {viewRow.start_date ?? "—"}</p>
              <p><span className="font-semibold">Status:</span> {viewRow.status}</p>
              <p><span className="font-semibold">Description:</span> {viewRow.description ?? "—"}</p>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setViewRow(null)}>Close</Button>
            {viewRow && <Button onClick={() => { const r = viewRow; setViewRow(null); openEdit(r); }}>Edit</Button>}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteRow} onOpenChange={(o) => !o && setDeleteRow(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete requirement?</DialogTitle>
            <DialogDescription>This will permanently delete {deleteRow?.title}. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteRow(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!deleteRow) return;
                const { error } = await supabase.from("requirements").delete().eq("id", deleteRow.id);
                if (error) toast.error(friendlyError(error));
                else {
                  toast.success("Requirement deleted");
                  setDeleteRow(null);
                  fetchRows();
                }
              }}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
