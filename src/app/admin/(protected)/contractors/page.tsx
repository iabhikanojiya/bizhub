"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, GitMerge, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/ui/search-bar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { VerifiedBadge } from "@/components/badges";
import type { VerificationStatus } from "@/types";
import { EmptyState, LoadingState } from "@/components/ui/states";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES, CATEGORY_MAP, INDUSTRIES, LOCATIONS } from "@/lib/constants";
import { ChipSelect } from "@/components/ui/chip-select";
import { normalizePhone } from "@/lib/phone";
import { PageHeader } from "@/components/layout/page-parts";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { friendlyError } from "@/lib/errors";
import { ClaimLinkDialog, type ClaimTarget } from "@/components/admin/claim-link-dialog";
import { OriginBadge, OriginTabs, matchesOrigin, originDescription, originOf, type OriginFilter } from "@/components/admin/listing-origin";
import { MergeDialog, type MergeListing } from "@/components/admin/merge-dialog";
import { ALL, FilterSelect, VERIFICATION_LABEL, optionsFrom } from "@/components/admin/filter-select";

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
  industries_served: string[] | null;
  /** Category slugs, from contractor_categories */
  services: string[];
  status: string;
  verification_status: string;
  claimed_by: string | null;
  claimed_at: string | null;
  created_by: string | null;
  created_at: string;
};

const INDUSTRY_OPTIONS = INDUSTRIES.map((i) => ({ value: i, label: i }));
const SERVICE_OPTIONS = CATEGORIES.map((c) => ({ value: c.id, label: c.label }));

export default function AdminContractorsPage() {
  const supabase = createClient();
  const [rows, setRows] = useState<ContractorRow[]>([]);
  const [q, setQ] = useState("");
  const [origin, setOrigin] = useState<OriginFilter>("all");
  const [cityFilter, setCityFilter] = useState(ALL);
  const [serviceFilter, setServiceFilter] = useState(ALL);
  const [verifyFilter, setVerifyFilter] = useState(ALL);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ContractorRow | null>(null);
  const [viewRow, setViewRow] = useState<ContractorRow | null>(null);
  const [deleteRow, setDeleteRow] = useState<ContractorRow | null>(null);
  const [claimRow, setClaimRow] = useState<ClaimTarget | null>(null);
  const [mergeRow, setMergeRow] = useState<MergeListing | null>(null);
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
      .select("*, contractor_contacts(contact_name, phone, email), contractor_categories(categories(slug))")
      .order("created_at", { ascending: false });
    if (error) {
      setError(friendlyError(error, "Couldn\'t load this page. Please retry."));
      toast.error(friendlyError(error, "Couldn't load the list. Please retry."));
    } else {
      type Joined = Omit<ContractorRow, "contact_name" | "phone" | "email" | "services"> & {
        contractor_contacts: { contact_name: string | null; phone: string | null; email: string | null } | null;
        contractor_categories: { categories: { slug: string } | null }[] | null;
      };
      setRows(
        ((data ?? []) as unknown as Joined[]).map(({ contractor_contacts: cc, contractor_categories: cats, ...row }) => ({
          ...row,
          services: (cats ?? []).map((c) => c.categories?.slug).filter((slug): slug is string => !!slug),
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
        (serviceFilter === ALL || c.services.includes(serviceFilter)) &&
        (verifyFilter === ALL || c.verification_status === verifyFilter) &&
        (!query || (c.business_name + " " + (c.city ?? "") + " " + (c.description ?? "")).toLowerCase().includes(query)),
    );
  }, [q, rows, origin, cityFilter, serviceFilter, verifyFilter]);

  const cityOptions = useMemo(() => optionsFrom(rows, (r) => [r.city], { known: LOCATIONS }), [rows]);
  const serviceOptions = useMemo(
    () => optionsFrom(rows, (r) => r.services, { known: CATEGORIES.map((c) => c.id), labelOf: (s) => CATEGORY_MAP[s] ?? s }),
    [rows],
  );
  const verifyOptions = useMemo(
    () => optionsFrom(rows, (r) => [r.verification_status], { known: ["verified", "pending", "unverified"], labelOf: (v) => VERIFICATION_LABEL[v] ?? v }),
    [rows],
  );
  const filtersOn = cityFilter !== ALL || serviceFilter !== ALL || verifyFilter !== ALL;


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
      const form = new FormData(e.currentTarget as HTMLFormElement);
      const services = form
        .getAll("services")
        .map(String)
        .filter((slug) => slug in CATEGORY_MAP);
      const industriesServed = form
        .getAll("industriesServed")
        .map(String)
        .filter((i) => (INDUSTRIES as readonly string[]).includes(i));
      const payload: any = {
        business_name: businessName.trim(),
        industries_served: industriesServed,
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

        // Services: add the newly picked ones, remove the unpicked ones
        const { data: cats, error: catError } = await supabase.from("categories").select("id, slug").in("slug", services.length ? services : ["-"]);
        if (catError) throw catError;
        const wanted = new Set((cats ?? []).map((c) => c.id));
        const { data: current, error: curError } = await supabase.from("contractor_categories").select("category_id").eq("contractor_id", contractorId);
        if (curError) throw curError;
        const have = new Set((current ?? []).map((c) => c.category_id));
        const toRemove = [...have].filter((id) => !wanted.has(id));
        const toAdd = [...wanted].filter((id) => !have.has(id));
        if (toRemove.length) {
          const { error: rmError } = await supabase.from("contractor_categories").delete().eq("contractor_id", contractorId).in("category_id", toRemove);
          if (rmError) throw rmError;
        }
        if (toAdd.length) {
          const { error: addError } = await supabase.from("contractor_categories").insert(toAdd.map((category_id) => ({ contractor_id: contractorId!, category_id })));
          if (addError) throw addError;
        }
      }
      toast.success(editing ? "Contractor updated" : "Contractor created");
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
    const { error } = await supabase.from("contractors").delete().eq("id", deleteRow.id);
    if (error) {
      toast.error(friendlyError(error));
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
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <FilterSelect label="Cities" value={cityFilter} onChange={setCityFilter} options={cityOptions} />
        <FilterSelect label="Services" value={serviceFilter} onChange={setServiceFilter} options={serviceOptions} />
        <FilterSelect label="Verification" value={verifyFilter} onChange={setVerifyFilter} options={verifyOptions} />
        {filtersOn && (
          <button
            type="button"
            onClick={() => { setCityFilter(ALL); setServiceFilter(ALL); setVerifyFilter(ALL); }}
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
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error} <button onClick={fetchRows} className="ml-2 font-semibold underline">Retry</button></div>
      ) : filtered.length === 0 ? (
        <div className="mt-4"><EmptyState title="No contractors match" description="Try a different search or add a new contractor." /></div>
      ) : (
        <div className="mt-4">
          {/* Phones: cards (a 5-column table doesn't fit) */}
          <ul className="space-y-2 md:hidden">
            {filtered.map((c) => (
              <li key={c.id} className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm">
                <button type="button" onClick={() => setViewRow(c)} className="block w-full min-w-0 text-left">
                      <p className="font-semibold leading-snug text-ink">{c.business_name}</p>
                      <p className="mt-0.5 text-xs text-ink-mute">{c.city ?? "—"} · {c.worker_capacity ?? "—"} workers</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-ink-mute">{c.services.length ? c.services.map((s) => CATEGORY_MAP[s] ?? s).join(", ") : "No services"}</p>
                </button>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
                  <div className="flex flex-wrap gap-1.5"><OriginBadge row={c} /><VerifiedBadge status={c.verification_status as VerificationStatus} /></div>
                  <div className="flex shrink-0 gap-1">
                        {!c.claimed_by && <Button variant="ghost" size="sm" aria-label="Claim link" title="Claim link for the owner" onClick={() => setClaimRow({ kind: "contractor", id: c.id, business_name: c.business_name, phone: c.phone })}><Link2 className="h-4 w-4" /></Button>}
                        {originOf(c) === "self" && <Button variant="ghost" size="sm" aria-label="Merge duplicate" title="Merge into your team listing" onClick={() => setMergeRow({ id: c.id, name: c.business_name, city: c.city })}><GitMerge className="h-4 w-4" /></Button>}
                        <Button variant="ghost" size="sm" aria-label="View contractor" title="View" onClick={() => setViewRow(c)}><Eye className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" aria-label="Edit contractor" title="Edit" onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" aria-label="Delete contractor" title="Delete" onClick={() => setDeleteRow(c)}><Trash2 className="h-4 w-4" /></Button>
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
                  <TableCell><p className="font-medium">{c.business_name}</p><p className="text-xs text-ink-mute">{c.services.length ? c.services.map((s) => CATEGORY_MAP[s] ?? s).join(", ") : "No services"} · {c.worker_capacity ?? "—"} workers</p></TableCell>
                  <TableCell>{c.city ?? "—"}</TableCell>
                  <TableCell><OriginBadge row={c} /></TableCell>
                  <TableCell><VerifiedBadge status={c.verification_status as any} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {!c.claimed_by && <Button variant="ghost" size="sm" aria-label="Claim link" title="Claim link for the owner" onClick={() => setClaimRow({ kind: "contractor", id: c.id, business_name: c.business_name, phone: c.phone })}><Link2 className="h-4 w-4" /></Button>}
                      {originOf(c) === "self" && <Button variant="ghost" size="sm" aria-label="Merge duplicate" title="Merge into your team listing" onClick={() => setMergeRow({ id: c.id, name: c.business_name, city: c.city })}><GitMerge className="h-4 w-4" /></Button>}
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
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit contractor" : "Add contractor"}</DialogTitle>
            <DialogDescription>Fields marked * are required.</DialogDescription>
          </DialogHeader>
          <form key={editing?.id ?? "new"} onSubmit={handleSubmit} className="space-y-4">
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
            <ChipSelect
              name="services"
              legend="Services offered"
              hint="Companies find contractors by these. The first one also picks the default card photo."
              options={SERVICE_OPTIONS}
              defaultValue={editing?.services ?? []}
            />
            <ChipSelect
              name="industriesServed"
              legend="Industries served"
              hint="Which kinds of companies this contractor supplies workers to."
              options={INDUSTRY_OPTIONS}
              defaultValue={editing?.industries_served ?? []}
            />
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
              <p><span className="font-semibold">Services:</span> {viewRow.services.length ? viewRow.services.map((s) => CATEGORY_MAP[s] ?? s).join(", ") : "—"}</p>
              <p><span className="font-semibold">Industries served:</span> {viewRow.industries_served?.length ? viewRow.industries_served.join(", ") : "—"}</p>
              <p><span className="font-semibold">Experience:</span> {viewRow.experience_years ?? "—"} yrs</p>
              <p><span className="font-semibold">Description:</span> {viewRow.description ?? "—"}</p>
              <p><span className="font-semibold">Status:</span> {viewRow.status} · {viewRow.verification_status}</p>
              <p>
                <span className="font-semibold">Listing:</span>{" "}{originDescription(viewRow)}
              </p>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setViewRow(null)}>Close</Button>
            {viewRow && <Button onClick={() => { const r = viewRow; setViewRow(null); openEdit(r); }}>Edit</Button>}
          </div>
        </DialogContent>
      </Dialog>

      <MergeDialog
        key={`merge-${mergeRow?.id ?? "closed"}`}
        kind="contractor"
        source={mergeRow}
        teamListings={rows.filter((r) => !r.claimed_by).map((r) => ({ id: r.id, name: r.business_name, city: r.city }))}
        onClose={() => setMergeRow(null)}
        onMerged={() => void fetchRows()}
      />
      <ClaimLinkDialog key={`claim-${claimRow?.id ?? "closed"}`} target={claimRow} onClose={() => setClaimRow(null)} />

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
