"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Eye, GitMerge, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/ui/search-bar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { VerifiedBadge } from "@/components/badges";
import { ClaimLinkDialog, type ClaimTarget } from "@/components/admin/claim-link-dialog";
import { OriginBadge, OriginTabs, matchesOrigin, originDescription, originOf, type OriginFilter } from "@/components/admin/listing-origin";
import { MergeDialog, type MergeListing } from "@/components/admin/merge-dialog";
import { ALL, FilterSelect, VERIFICATION_LABEL, optionsFrom } from "@/components/admin/filter-select";
import type { VerificationStatus } from "@/types";
import { EmptyState, LoadingState } from "@/components/ui/states";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { INDUSTRIES, LOCATIONS } from "@/lib/constants";
import { normalizePhone } from "@/lib/phone";
import { PageHeader } from "@/components/layout/page-parts";
import { friendlyError } from "@/lib/errors";
import { BANNER_BUCKETS, bannerUrl } from "@/lib/images";
import { ACCEPTED_IMAGE_TYPES, resizeImage } from "@/components/forms/banner-upload";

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
  claimed_at: string | null;
  created_by: string | null;
  created_at: string;
};

export default function AdminCompaniesPage() {
  const supabase = createClient();
  const [rows, setRows] = useState<CompanyRow[]>([]);
  const [q, setQ] = useState("");
  const [origin, setOrigin] = useState<OriginFilter>("all");
  const [cityFilter, setCityFilter] = useState(ALL);
  const [industryFilter, setIndustryFilter] = useState(ALL);
  const [verifyFilter, setVerifyFilter] = useState(ALL);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CompanyRow | null>(null);
  const [viewRow, setViewRow] = useState<CompanyRow | null>(null);
  const [deleteRow, setDeleteRow] = useState<CompanyRow | null>(null);
  const [claimRow, setClaimRow] = useState<ClaimTarget | null>(null);
  const [mergeRow, setMergeRow] = useState<MergeListing | null>(null);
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
  const [workforce, setWorkforce] = useState("");
  const [gst, setGst] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  async function fetchRows() {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from("companies")
      .select("*, company_contacts(contact_name, phone, email)")
      .order("created_at", { ascending: false });
    if (error) {
      setError(friendlyError(error, "Couldn\'t load this page. Please retry."));
      toast.error(friendlyError(error, "Couldn't load the list. Please retry."));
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
    return rows.filter(
      (c) =>
        matchesOrigin(c, origin) &&
        (cityFilter === ALL || c.city === cityFilter) &&
        (industryFilter === ALL || c.industry === industryFilter) &&
        (verifyFilter === ALL || c.verification_status === verifyFilter) &&
        (!query || (c.name + " " + (c.city ?? "") + " " + (c.industry ?? "")).toLowerCase().includes(query)),
    );
  }, [q, rows, origin, cityFilter, industryFilter, verifyFilter]);

  const cityOptions = useMemo(() => optionsFrom(rows, (r) => [r.city], { known: LOCATIONS }), [rows]);
  const industryOptions = useMemo(() => optionsFrom(rows, (r) => [r.industry], { known: INDUSTRIES }), [rows]);
  const verifyOptions = useMemo(
    () => optionsFrom(rows, (r) => [r.verification_status], { known: ["verified", "pending", "unverified"], labelOf: (v) => VERIFICATION_LABEL[v] ?? v }),
    [rows],
  );
  const filtersOn = cityFilter !== ALL || industryFilter !== ALL || verifyFilter !== ALL;

  function openAdd() {
    setEditing(null);
    setName(""); setContactName(""); setPhone(""); setEmail(""); setCity(""); setIndustry(""); setAddress(""); setWebsite(""); setDescription(""); setWorkforce(""); setGst(""); setImageFile(null); setImagePreview(null); setRemoveImage(false);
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
    setWorkforce(row.employee_count ?? "");
    setGst(row.gst ?? "");
    setImageFile(null);
    setImagePreview(bannerUrl(row.cover_image_url, "company") ?? null);
    setRemoveImage(false);
    setDialogOpen(true);
  }

  function onImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (file && !ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Please choose a JPG, PNG or WebP image.");
      e.target.value = "";
      return;
    }
    setImageFile(file);
    if (file) {
      setImagePreview(URL.createObjectURL(file));
      setRemoveImage(false);
    }
  }

  /** Upload the chosen photo to the company's banner folder (or clear it), then delete older files there. */
  async function saveBanner(companyId: string) {
    if (!imageFile && !removeImage) return;
    const bucket = supabase.storage.from(BANNER_BUCKETS.company);
    let path: string | null = null;
    if (imageFile) {
      const { blob, ext } = await resizeImage(imageFile);
      path = `${companyId}/${Date.now()}.${ext}`;
      const { error: upError } = await bucket.upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
      if (upError) throw upError;
    }
    const { error } = await supabase.from("companies").update({ cover_image_url: path }).eq("id", companyId);
    if (error) {
      if (path) await bucket.remove([path]);
      throw error;
    }
    const { data: files } = await bucket.list(companyId, { limit: 100 });
    const stale = (files ?? []).map((f) => `${companyId}/${f.name}`).filter((p) => p !== path);
    if (stale.length) await bucket.remove(stale);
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
      const payload: any = {
        name: name.trim(),
        city: city || null,
        industry: industry || null,
        address: address.trim() || null,
        website: website.trim() || null,
        description: description.trim() || null,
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
      if (companyId) await saveBanner(companyId);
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
      toast.error(friendlyError(err, "Couldn't save. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteRow) return;
    const { error } = await supabase.from("companies").delete().eq("id", deleteRow.id);
    if (error) {
      toast.error(friendlyError(error));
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
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <FilterSelect label="Cities" value={cityFilter} onChange={setCityFilter} options={cityOptions} />
        <FilterSelect label="Industries" value={industryFilter} onChange={setIndustryFilter} options={industryOptions} />
        <FilterSelect label="Verification" value={verifyFilter} onChange={setVerifyFilter} options={verifyOptions} />
        {filtersOn && (
          <button
            type="button"
            onClick={() => { setCityFilter(ALL); setIndustryFilter(ALL); setVerifyFilter(ALL); }}
            className="cursor-pointer text-sm font-semibold text-brand-700 hover:underline sm:ml-1"
          >
            Clear filters
          </button>
        )}
      </div>
      <OriginTabs rows={rows} value={origin} onChange={setOrigin} />
      {(filtersOn || q.trim()) && <p className="mt-2 text-sm text-ink-mute">Showing {filtered.length} of {rows.length}</p>}

      {loading ? (
        <LoadingState label="Loading…" className="mt-4" />
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error} <button onClick={fetchRows} className="ml-2 font-semibold underline">Retry</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-4"><EmptyState title="No companies match" description="Try a different search or add a new company." /></div>
      ) : (
        <div className="mt-4">
          {/* Phones: cards (a 5-column table doesn't fit) */}
          <ul className="space-y-2 md:hidden">
            {filtered.map((c) => (
              <li key={c.id} className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm">
                <button type="button" onClick={() => setViewRow(c)} className="block w-full min-w-0 text-left">
                      <p className="font-semibold leading-snug text-ink">{c.name}</p>
                      <p className="mt-0.5 text-xs text-ink-mute">{c.industry ?? "—"} · {c.city ?? "—"}</p>
                </button>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
                  <div className="flex flex-wrap gap-1.5"><OriginBadge row={c} /><VerifiedBadge status={c.verification_status as VerificationStatus} /></div>
                  <div className="flex shrink-0 gap-1">
                        {!c.claimed_by && <Button variant="ghost" size="sm" aria-label="Claim link" title="Claim link for the owner" onClick={() => setClaimRow({ kind: "company", id: c.id, business_name: c.name, phone: c.phone })}><Link2 className="h-4 w-4" /></Button>}
                        {originOf(c) === "self" && <Button variant="ghost" size="sm" aria-label="Merge duplicate" title="Merge into your team listing" onClick={() => setMergeRow({ id: c.id, name: c.name, city: c.city })}><GitMerge className="h-4 w-4" /></Button>}
                        <Button variant="ghost" size="sm" aria-label="View company" title="View" onClick={() => setViewRow(c)}><Eye className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" aria-label="Edit company" title="Edit" onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" aria-label="Delete company" title="Delete" onClick={() => setDeleteRow(c)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                </div>
              </li>
            ))}
          </ul>
          {/* Tablet and up: table */}
          <div className="hidden md:block">
          <Table>
            <TableHeader><TableRow><TableHead>Business</TableHead><TableHead>Location</TableHead><TableHead>Listing</TableHead><TableHead>Verified</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell><p className="font-medium">{c.name}</p><p className="text-xs text-ink-mute">{c.industry ?? "—"}</p></TableCell>
                  <TableCell>{c.city ?? "—"}</TableCell>
                  <TableCell><OriginBadge row={c} /></TableCell>
                  <TableCell><VerifiedBadge status={c.verification_status as any} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {!c.claimed_by && <Button variant="ghost" size="sm" aria-label="Claim link" title="Claim link for the owner" onClick={() => setClaimRow({ kind: "company", id: c.id, business_name: c.name, phone: c.phone })}><Link2 className="h-4 w-4" /></Button>}
                      {originOf(c) === "self" && <Button variant="ghost" size="sm" aria-label="Merge duplicate" title="Merge into your team listing" onClick={() => setMergeRow({ id: c.id, name: c.name, city: c.city })}><GitMerge className="h-4 w-4" /></Button>}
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
            <Field label="Company banner" hint="Shown at the top of the company's card and page. JPG, PNG or WebP; large photos are resized.">
              <div className="space-y-2">
                <Input type="file" accept={ACCEPTED_IMAGE_TYPES.join(",")} onChange={onImageFileChange} className="cursor-pointer file:mr-3 file:rounded file:border-0 file:bg-ink file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white hover:file:bg-stone-800" />
                {imagePreview && !removeImage && (
                  <div className="relative mt-2 overflow-hidden rounded-md border border-stone-200">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local / storage preview */}
                    <img src={imagePreview} alt="Banner preview" className="h-32 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => { setImageFile(null); setImagePreview(null); setRemoveImage(true); }}
                      className="absolute right-2 top-2 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-ink shadow-sm hover:bg-white"
                    >
                      Remove
                    </button>
                  </div>
                )}
                {imageFile && <p className="text-xs text-ink-mute">Selected: {imageFile.name}. It will be uploaded when you save.</p>}
                {removeImage && <p className="text-xs text-ink-mute">The banner will be removed when you save; a stock photo will be shown.</p>}
                {!imageFile && !imagePreview && !removeImage && <p className="text-xs text-ink-mute">No banner: a stock photo is shown.</p>}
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
              <p><span className="font-semibold">Banner:</span> {viewRow.cover_image_url ? "Uploaded" : "Stock photo"}</p>
              <p><span className="font-semibold">Description:</span> {viewRow.description ?? "—"}</p>
              <p><span className="font-semibold">Status:</span> {viewRow.status} · {viewRow.verification_status}</p>
              <p><span className="font-semibold">Listing:</span> {originDescription(viewRow)}</p>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setViewRow(null)}>Close</Button>
            {viewRow && <Button onClick={() => { const r = viewRow; setViewRow(null); openEdit(r); }}>Edit</Button>}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <MergeDialog
        key={`merge-${mergeRow?.id ?? "closed"}`}
        kind="company"
        source={mergeRow}
        teamListings={rows.filter((r) => !r.claimed_by).map((r) => ({ id: r.id, name: r.name, city: r.city }))}
        onClose={() => setMergeRow(null)}
        onMerged={() => void fetchRows()}
      />
      <ClaimLinkDialog key={`claim-${claimRow?.id ?? "closed"}`} target={claimRow} onClose={() => setClaimRow(null)} />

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
