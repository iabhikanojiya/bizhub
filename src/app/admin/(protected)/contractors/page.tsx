"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/ui/search-bar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { VerifiedBadge, ClaimedBadge } from "@/components/badges";
import { EmptyState } from "@/components/ui/states";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORY_MAP } from "@/lib/constants";
import { LOCATIONS } from "@/lib/constants";
import { normalizePhone } from "@/lib/phone";
import { PageHeader } from "@/components/layout/page-parts";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

type ContractorRow = {
  id: string;
  business_name: string;
  city: string | null;
  /** From contractor_contacts (private table) */
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  description: string | null;
  worker_capacity: number | null;
  experience_years: number | null;
  status: string;
  verification_status: string;
  claimed_by: string | null;
  created_at: string;
};

export default function AdminContractorsPage() {
  const supabase = createClient();
  const [rows, setRows] = useState<ContractorRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ContractorRow | null>(null);
  const [viewRow, setViewRow] = useState<ContractorRow | null>(null);
  const [deleteRow, setDeleteRow] = useState<ContractorRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [businessName, setBusinessName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [workerCapacity, setWorkerCapacity] = useState("20");
  const [experienceYears, setExperienceYears] = useState("2");
  const [description, setDescription] = useState("");

  async function fetchRows() {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from("contractors")
      .select("*, contractor_contacts(contact_name, phone, email)")
      .order("created_at", { ascending: false });
    if (error) {
      setError(error.message);
      toast.error(`Failed to load: ${error.message}`);
    } else {
      type Joined = Omit<ContractorRow, "contact_name" | "phone" | "email"> & {
        contractor_contacts: { contact_name: string | null; phone: string | null; email: string | null } | null;
      };
      setRows(
        ((data ?? []) as unknown as Joined[]).map(({ contractor_contacts: cc, ...row }) => ({
          ...row,
          contact_name: cc?.contact_name ?? null,
          phone: cc?.phone ?? null,
          email: cc?.email ?? null,
        })),
      );
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchRows();
  }, []);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((c) => (c.business_name + " " + (c.city ?? "") + " " + (c.description ?? "")).toLowerCase().includes(query));
  }, [q, rows]);

  function openAdd() {
    setEditing(null);
    setBusinessName(""); setContactName(""); setPhone(""); setEmail(""); setCity(""); setWorkerCapacity("20"); setExperienceYears("2"); setDescription("");
    setDialogOpen(true);
  }

  function openEdit(row: ContractorRow) {
    setEditing(row);
    setBusinessName(row.business_name ?? "");
    setContactName(row.contact_name ?? "");
    setPhone(row.phone ?? "");
    setEmail(row.email ?? "");
    setCity(row.city ?? "");
    setWorkerCapacity(String(row.worker_capacity ?? 20));
    setExperienceYears(String(row.experience_years ?? 2));
    setDescription(row.description ?? "");
    setDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!businessName.trim() || businessName.trim().length < 2) {
      toast.error("Business name is required");
      return;
    }
    const normalizedPhone = phone.trim() ? normalizePhone(phone) : null;
    if (phone.trim() && !normalizedPhone) {
      toast.error("Enter a valid 10-digit Indian mobile number");
      return;
    }
    setSaving(true);
    try {
      const payload: any = {
        business_name: businessName.trim(),
        city: city || null,
        worker_capacity: workerCapacity ? parseInt(workerCapacity, 10) : null,
        experience_years: experienceYears ? parseInt(experienceYears, 10) : null,
        description: description.trim() || null,
      };
      let contractorId = editing?.id;
      if (editing) {
        // Never touch status / verification on edit — those are managed on the Verification page
        const { error } = await supabase.from("contractors").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("contractors")
          .insert({ ...payload, status: "active", verification_status: "unverified", service_cities: city ? [city] : [] })
          .select("id")
          .single();
        if (error) throw error;
        contractorId = data.id;
      }
      if (contractorId) {
        const { error } = await supabase.from("contractor_contacts").upsert({
          contractor_id: contractorId,
          contact_name: contactName.trim() || null,
          phone: normalizedPhone,
          email: email.trim().toLowerCase() || null,
        });
        if (error) throw error;
      }
      toast.success(editing ? "Contractor updated" : "Contractor created");
      setDialogOpen(false);
      fetchRows();
    } catch (err: any) {
      toast.error(err.message ?? "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteRow) return;
    const { error } = await supabase.from("contractors").delete().eq("id", deleteRow.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Contractor deleted");
    setDeleteRow(null);
    fetchRows();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title={`Contractors (${rows.length})`}
        description="Add and manage contractor profiles, contacts and verification."
        action={<Button variant="accent" size="lg" onClick={openAdd}><Plus /> Add contractor</Button>}
      />
      <div><SearchBar value={q} onChange={setQ} placeholder="Search contractors…" /></div>
      {loading ? (
        <div className="mt-6 space-y-2"><div className="h-12 animate-pulse rounded-2xl bg-stone-200/60" /><div className="h-12 animate-pulse rounded-2xl bg-stone-200/60" /></div>
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error} <button onClick={fetchRows} className="ml-2 font-semibold underline">Retry</button></div>
      ) : filtered.length === 0 ? (
        <div className="mt-4"><EmptyState title="No contractors match" description="Try a different search or add a new contractor." /></div>
      ) : (
        <div className="mt-4">
          <Table>
            <TableHeader><TableRow><TableHead>Business</TableHead><TableHead>Location</TableHead><TableHead>Owner</TableHead><TableHead>Verified</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell><p className="font-medium">{c.business_name}</p><p className="text-xs text-ink-mute">{c.city ?? "—"} · {c.worker_capacity ?? "—"} workers</p></TableCell>
                  <TableCell>{c.city ?? "—"}</TableCell>
                  <TableCell><ClaimedBadge status={c.claimed_by ? "claimed" : "unclaimed"} /></TableCell>
                  <TableCell><VerifiedBadge status={c.verification_status as any} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" aria-label="View contractor" title="View" onClick={() => setViewRow(c)}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" aria-label="Edit contractor" title="Edit" onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" aria-label="Delete contractor" title="Delete" onClick={() => setDeleteRow(c)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit contractor" : "Add contractor"}</DialogTitle>
            <DialogDescription>Fields marked * are required.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Business name" required><Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g. Shakti Workforce" required /></Field>
            <Field label="Contact person" hint="Private — shown only to signed-in members with complete profiles">
              <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="e.g. Ravi Patel" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone"><Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" inputMode="tel" /></Field>
              <Field label="Email"><Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="contact@contractor.com" type="email" /></Field>
            </div>
            <Field label="City">
              <Select value={city} onValueChange={setCity}>
                <SelectTrigger><span>{city || "Select city"}</span></SelectTrigger>
                <SelectContent>{LOCATIONS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Worker capacity"><Input type="number" value={workerCapacity} onChange={(e) => setWorkerCapacity(e.target.value)} min={1} /></Field>
              <Field label="Experience (years)"><Input type="number" value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} min={0} /></Field>
            </div>
            <Field label="Description"><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Services, capacity, compliance..." /></Field>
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
            <DialogTitle>{viewRow?.business_name}</DialogTitle>
            <DialogDescription>Contractor details</DialogDescription>
          </DialogHeader>
          {viewRow && (
            <div className="space-y-3 text-sm">
              <p><span className="font-semibold">Location:</span> {viewRow.city ?? "—"}</p>
              <p><span className="font-semibold">Contact person:</span> {viewRow.contact_name ?? "—"}</p>
              <p><span className="font-semibold">Phone:</span> {viewRow.phone ?? "—"}</p>
              <p><span className="font-semibold">Email:</span> {viewRow.email ?? "—"}</p>
              <p><span className="font-semibold">Capacity:</span> {viewRow.worker_capacity ?? "—"} workers</p>
              <p><span className="font-semibold">Experience:</span> {viewRow.experience_years ?? "—"} yrs</p>
              <p><span className="font-semibold">Description:</span> {viewRow.description ?? "—"}</p>
              <p><span className="font-semibold">Status:</span> {viewRow.status} · {viewRow.verification_status}</p>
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
            <DialogTitle>Delete contractor?</DialogTitle>
            <DialogDescription>This will permanently delete {deleteRow?.business_name}. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteRow(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
