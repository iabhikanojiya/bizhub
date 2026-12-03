"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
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
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { INDUSTRIES, LOCATIONS } from "@/lib/constants";
import { normalizePhone } from "@/lib/phone";
import { PageHeader } from "@/components/layout/page-parts";

type CompanyRow = {
  id: string;
  name: string;
  city: string | null;
  industry: string | null;
  /** From company_contacts (private table) */
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  description: string | null;
  website: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  employee_count: string | null;
  gst: string | null;
  status: string;
  verification_status: string;
  claimed_by: string | null;
  created_at: string;
};

export default function AdminCompaniesPage() {
  const supabase = createClient();
  const [rows, setRows] = useState<CompanyRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CompanyRow | null>(null);
  const [viewRow, setViewRow] = useState<CompanyRow | null>(null);
  const [deleteRow, setDeleteRow] = useState<CompanyRow | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [industry, setIndustry] = useState("");
  const [address, setAddress] = useState("");
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [workforce, setWorkforce] = useState("");
  const [gst, setGst] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  async function fetchRows() {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from("companies")
      .select("*, company_contacts(contact_name, phone, email)")
      .order("created_at", { ascending: false });
    if (error) {
      setError(error.message);
      toast.error(`Failed to load: ${error.message}`);
    } else {
      type Joined = Omit<CompanyRow, "contact_name" | "phone" | "email"> & {
        company_contacts: { contact_name: string | null; phone: string | null; email: string | null } | null;
      };
      setRows(
        ((data ?? []) as unknown as Joined[]).map(({ company_contacts: cc, ...row }) => ({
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
    return rows.filter((c) => (c.name + " " + (c.city ?? "") + " " + (c.industry ?? "")).toLowerCase().includes(query));
  }, [q, rows]);

  function openAdd() {
    setEditing(null);
    setName(""); setContactName(""); setPhone(""); setEmail(""); setCity(""); setIndustry(""); setAddress(""); setWebsite(""); setDescription(""); setImageUrl(""); setWorkforce(""); setGst(""); setImageFile(null); setImagePreview(null);
    setDialogOpen(true);
  }

  function openEdit(row: CompanyRow) {
    setEditing(row);
    setName(row.name ?? "");
    setContactName(row.contact_name ?? "");
    setPhone(row.phone ?? "");
    setEmail(row.email ?? "");
    setCity(row.city ?? "");
    setIndustry(row.industry ?? "");
    setAddress(row.address ?? "");
    setWebsite(row.website ?? "");
    setDescription(row.description ?? "");
    setImageUrl(row.cover_image_url ?? row.logo_url ?? "");
    setWorkforce(row.employee_count ?? "");
    setGst(row.gst ?? "");
    setImageFile(null);
    setImagePreview(row.cover_image_url ?? row.logo_url ?? null);
    setDialogOpen(true);
  }

  function onImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setImageFile(file);
    if (file) {
      const preview = URL.createObjectURL(file);
      setImagePreview(preview);
      // Clear URL input when file is selected, or keep it as fallback
      // setImageUrl("");
    } else {
      setImagePreview(imageUrl || null);
    }
  }

  async function uploadImageIfNeeded(): Promise<string | null> {
    if (!imageFile) return imageUrl.trim() || null;
    const fileExt = imageFile.name.split(".").pop() ?? "jpg";
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
    const filePath = `companies/${fileName}`;
    // Try to upload to Supabase Storage buckets
    const buckets = ["company-images", "companies", "public", "images"];
    for (const bucket of buckets) {
      const { error } = await supabase.storage.from(bucket).upload(filePath, imageFile, { cacheControl: "3600", upsert: false });
      if (!error) {
        const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
        return data.publicUrl;
      }
      if (error.message.includes("Bucket not found") || error.message.includes("not found")) {
        continue;
      }
      console.warn(`Upload to bucket ${bucket} failed:`, error.message);
      continue;
    }
    // Fallback: convert file to base64 data URL for demo persistence (stored directly in DB)
    // This ensures the image persists even without a storage bucket
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => resolve(imagePreview);
      reader.readAsDataURL(imageFile);
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      toast.error("Business name is required");
      return;
    }
    if (gst.trim() && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gst.trim().toUpperCase())) {
      toast.error("Enter a valid GST number (e.g. 24AABCS1234F1Z5)");
      return;
    }
    const normalizedPhone = phone.trim() ? normalizePhone(phone) : null;
    if (phone.trim() && !normalizedPhone) {
      toast.error("Enter a valid 10-digit Indian mobile number");
      return;
    }
    setSaving(true);
    try {
      const uploadedUrl = await uploadImageIfNeeded();
      const payload: any = {
        name: name.trim(),
        city: city || null,
        industry: industry || null,
        address: address.trim() || null,
        website: website.trim() || null,
        description: description.trim() || null,
        cover_image_url: uploadedUrl,
        logo_url: uploadedUrl,
        employee_count: workforce || null,
        gst: gst.trim().toUpperCase() || null,
      };
      let companyId = editing?.id;
      if (editing) {
        const { error } = await supabase.from("companies").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("companies")
          .insert({ ...payload, status: "active", verification_status: "unverified" } as any)
          .select("id")
          .single();
        if (error) throw error;
        companyId = data.id;
      }
      // Contact details live in the private company_contacts table
      if (companyId) {
        const { error } = await supabase.from("company_contacts").upsert({
          company_id: companyId,
          contact_name: contactName.trim() || null,
          phone: normalizedPhone,
          email: email.trim().toLowerCase() || null,
        });
        if (error) throw error;
      }
      toast.success(editing ? "Company updated" : "Company created");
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
    const { error } = await supabase.from("companies").delete().eq("id", deleteRow.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Company deleted");
    setDeleteRow(null);
    fetchRows();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title={`Companies (${rows.length})`}
        description="Add and manage company profiles, contacts and verification."
        action={<Button variant="accent" size="lg" onClick={openAdd}><Plus /> Add company</Button>}
      />
      <div><SearchBar value={q} onChange={setQ} placeholder="Search companies…" /></div>

      {loading ? (
        <div className="mt-6 space-y-2">
          <div className="h-12 animate-pulse rounded-2xl bg-stone-200/60" />
          <div className="h-12 animate-pulse rounded-2xl bg-stone-200/60" />
          <div className="h-12 animate-pulse rounded-2xl bg-stone-200/60" />
        </div>
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error} <button onClick={fetchRows} className="ml-2 font-semibold underline">Retry</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-4"><EmptyState title="No companies match" description="Try a different search or add a new company." /></div>
      ) : (
        <div className="mt-4">
          <Table>
            <TableHeader><TableRow><TableHead>Business</TableHead><TableHead>Location</TableHead><TableHead>Owner</TableHead><TableHead>Verified</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell><p className="font-medium">{c.name}</p><p className="text-xs text-ink-mute">{c.industry ?? "—"}</p></TableCell>
                  <TableCell>{c.city ?? "—"}</TableCell>
                  <TableCell><ClaimedBadge status={c.claimed_by ? "claimed" : "unclaimed"} /></TableCell>
                  <TableCell><VerifiedBadge status={c.verification_status as any} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" aria-label="View company" title="View" onClick={() => setViewRow(c)}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" aria-label="Edit company" title="Edit" onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" aria-label="Delete company" title="Delete" onClick={() => setDeleteRow(c)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit company" : "Add company"}</DialogTitle>
            <DialogDescription>Fields marked * are required. This will be visible to contractors.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Business name" required><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Shree Balaji Foods" required /></Field>
            <Field label="HR / contact person" hint="Private — shown only to signed-in members with complete profiles">
              <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="e.g. Priya Sharma" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone"><Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" inputMode="tel" /></Field>
              <Field label="Email"><Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="contact@company.com" type="email" /></Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="City">
                <Select value={city} onValueChange={setCity}>
                  <SelectTrigger><span>{city || "Select city"}</span></SelectTrigger>
                  <SelectContent>{LOCATIONS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Industry">
                <Select value={industry} onValueChange={setIndustry}>
                  <SelectTrigger><span>{industry || "Select industry"}</span></SelectTrigger>
                  <SelectContent>{INDUSTRIES.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            </div>
            <Field label="Address"><Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Plot 42, Vatva GIDC, Ahmedabad" /></Field>
            <Field label="Website"><Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://example.com" /></Field>
            <Field label="Company Image" hint="Upload from computer or paste image URL — will be shown on company card">
              <div className="space-y-2">
                <Input type="file" accept="image/*" onChange={onImageFileChange} className="cursor-pointer file:mr-3 file:rounded file:border-0 file:bg-ink file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white hover:file:bg-stone-800" />
                <div className="flex items-center gap-2">
                  <span className="h-px flex-1 bg-stone-200" />
                  <span className="text-xs text-ink-mute">or paste URL</span>
                  <span className="h-px flex-1 bg-stone-200" />
                </div>
                <Input value={imageUrl} onChange={(e) => { setImageUrl(e.target.value); if (e.target.value) setImagePreview(e.target.value); }} placeholder="https://example.com/image.jpg" />
                {(imagePreview || imageUrl) && (
                  <div className="mt-2 overflow-hidden rounded-md border border-stone-200">
                    <img src={imagePreview || imageUrl} alt="Preview" className="h-32 w-full object-cover" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />
                  </div>
                )}
                {imageFile && <p className="text-xs text-ink-mute">Selected: {imageFile.name} ({(imageFile.size / 1024).toFixed(1)} KB) — will be uploaded on save</p>}
                {!imageFile && !imageUrl && <p className="text-xs text-ink-mute">No image selected. You can upload from your computer or paste a URL.</p>}
              </div>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Workforce">
                <Select value={workforce} onValueChange={setWorkforce}>
                  <SelectTrigger><span>{workforce || "Select size"}</span></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1-10">1-10 employees</SelectItem>
                    <SelectItem value="10-50">10-50 employees</SelectItem>
                    <SelectItem value="50-100">50-100 employees</SelectItem>
                    <SelectItem value="100-200">100-200 employees</SelectItem>
                    <SelectItem value="200-500">200-500 employees</SelectItem>
                    <SelectItem value="500-1000">500-1000 employees</SelectItem>
                    <SelectItem value="1000+">1000+ employees</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="GST Number" hint="15-character GSTIN">
                <Input value={gst} onChange={(e) => setGst(e.target.value.toUpperCase())} placeholder="24AABCS1234F1Z5" maxLength={15} />
              </Field>
            </div>
            <Field label="Description"><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Describe the business and hiring needs..." /></Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Update" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={!!viewRow} onOpenChange={(o) => !o && setViewRow(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{viewRow?.name}</DialogTitle>
            <DialogDescription>Company details</DialogDescription>
          </DialogHeader>
          {viewRow && (
            <div className="space-y-3 text-sm">
              {viewRow.cover_image_url && (
                <div className="overflow-hidden rounded-md border border-stone-200">
                  <img src={viewRow.cover_image_url} alt={viewRow.name} className="h-40 w-full object-cover" />
                </div>
              )}
              <p><span className="font-semibold">Industry:</span> {viewRow.industry ?? "—"}</p>
              <p><span className="font-semibold">Location:</span> {viewRow.city ?? "—"}</p>
              <p><span className="font-semibold">Contact person:</span> {viewRow.contact_name ?? "—"}</p>
              <p><span className="font-semibold">Phone:</span> {viewRow.phone ?? "—"}</p>
              <p><span className="font-semibold">Email:</span> {viewRow.email ?? "—"}</p>
              <p><span className="font-semibold">Address:</span> {viewRow.address ?? "—"}</p>
              <p><span className="font-semibold">Website:</span> {viewRow.website ?? "—"}</p>
              <p><span className="font-semibold">Workforce:</span> {viewRow.employee_count ?? "—"}</p>
              <p><span className="font-semibold">GST:</span> {viewRow.gst ?? "—"}</p>
              <p><span className="font-semibold">Image:</span> {viewRow.cover_image_url ?? viewRow.logo_url ?? "—"}</p>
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

      {/* Delete Confirmation */}
      <Dialog open={!!deleteRow} onOpenChange={(o) => !o && setDeleteRow(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete company?</DialogTitle>
            <DialogDescription>This will permanently delete {deleteRow?.name}. This cannot be undone.</DialogDescription>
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
