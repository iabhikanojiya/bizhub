"use client";

import { LoadingState } from "@/components/ui/states";
import { useEffect, useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { friendlyError } from "@/lib/errors";

type LocationRow = {
  id: string;
  city: string;
  state: string | null;
  country: string;
  pincode: string | null;
  created_at: string;
};

export default function AdminLocationsPage() {
  const supabase = createClient();
  const [rows, setRows] = useState<LocationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<LocationRow | null>(null);
  const [viewRow, setViewRow] = useState<LocationRow | null>(null);
  const [deleteRow, setDeleteRow] = useState<LocationRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [city, setCity] = useState("");
  const [stateVal, setStateVal] = useState("");
  const [country, setCountry] = useState("India");
  const [pincode, setPincode] = useState("");

  async function fetchRows() {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase.from("locations").select("*").order("city");
    if (error) {
      setError(friendlyError(error, "Couldn\'t load this page. Please retry."));
      toast.error(friendlyError(error));
    } else {
      setRows((data as LocationRow[]) ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchRows();
  }, []);

  function openAdd() {
    setEditing(null);
    setCity(""); setStateVal(""); setCountry("India"); setPincode("");
    setDialogOpen(true);
  }

  function openEdit(row: LocationRow) {
    setEditing(row);
    setCity(row.city ?? "");
    setStateVal(row.state ?? "");
    setCountry(row.country ?? "India");
    setPincode(row.pincode ?? "");
    setDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!city.trim() || city.trim().length < 2) {
      toast.error("City is required");
      return;
    }
    setSaving(true);
    try {
      const payload: any = {
        city: city.trim(),
        state: stateVal.trim() || null,
        country: country.trim() || "India",
        pincode: pincode.trim() || null,
      };
      let error;
      if (editing) {
        const { error: e } = await supabase.from("locations").update(payload).eq("id", editing.id);
        error = e ?? undefined;
      } else {
        const { error: e } = await supabase.from("locations").insert(payload).select();
        error = e ?? undefined;
      }
      if (error) throw error;
      toast.success(editing ? "Location updated" : "Location created");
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
    const { error } = await supabase.from("locations").delete().eq("id", deleteRow.id);
    if (error) {
      toast.error(friendlyError(error));
      return;
    }
    toast.success("Location deleted");
    setDeleteRow(null);
    fetchRows();
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[40px] sm:leading-[1.08]">Locations</h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft">Cities served. Admin can create and manage locations.</p>
        </div>
        <Button variant="accent" size="lg" onClick={openAdd}><Plus /> Add location</Button>
      </div>

      {loading ? (
        <LoadingState label="Loading…" className="mt-4" />
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error} <button onClick={fetchRows} className="ml-2 font-semibold underline">Retry</button></div>
      ) : rows.length === 0 ? (
        <div className="mt-6 rounded-md border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="text-sm font-medium">No locations yet</p>
          <p className="mt-1 text-sm text-ink-mute">Add your first city to enable location-based discovery.</p>
        </div>
      ) : (
        <div className="mt-4">
          {/* Phones: cards (a 5-column table doesn't fit) */}
          <ul className="space-y-2 md:hidden">
            {rows.map((l) => (
              <li key={l.id} className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm">
                <button type="button" onClick={() => setViewRow(l)} className="block w-full min-w-0 text-left">
                      <p className="font-semibold leading-snug text-ink">{l.city}</p>
                      <p className="mt-0.5 text-xs text-ink-mute">{[l.state, l.country, l.pincode].filter(Boolean).join(" · ") || "—"}</p>
                </button>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
                  <Badge>Active</Badge>
                  <div className="flex shrink-0 gap-1">
                        <Button variant="ghost" size="sm" aria-label="View location" title="View" onClick={() => setViewRow(l)}><Eye className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" aria-label="Edit location" title="Edit" onClick={() => openEdit(l)}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" aria-label="Delete location" title="Delete" onClick={() => setDeleteRow(l)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                </div>
              </li>
            ))}
          </ul>
          {/* Tablet and up: table */}
          <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>City</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Pincode</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-medium">{l.city}</TableCell>
                  <TableCell>{l.state ?? "—"}</TableCell>
                  <TableCell>{l.country}</TableCell>
                  <TableCell>{l.pincode ?? "—"}</TableCell>
                  <TableCell><Badge>Active</Badge></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" aria-label="View location" title="View" onClick={() => setViewRow(l)}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" aria-label="Edit location" title="Edit" onClick={() => openEdit(l)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" aria-label="Delete location" title="Delete" onClick={() => setDeleteRow(l)}><Trash2 className="h-4 w-4" /></Button>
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
            <DialogTitle>{editing ? "Edit location" : "Add location"}</DialogTitle>
            <DialogDescription>City is required. State and pincode are optional.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="City" required><Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Ahmedabad" required /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="State"><Input value={stateVal} onChange={(e) => setStateVal(e.target.value)} placeholder="Gujarat" /></Field>
              <Field label="Country"><Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="India" /></Field>
            </div>
            <Field label="Pincode"><Input value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="382445" /></Field>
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
            <DialogTitle>{viewRow?.city}</DialogTitle>
            <DialogDescription>Location details</DialogDescription>
          </DialogHeader>
          {viewRow && (
            <div className="space-y-2 text-sm">
              <p><span className="font-semibold">City:</span> {viewRow.city}</p>
              <p><span className="font-semibold">State:</span> {viewRow.state ?? "—"}</p>
              <p><span className="font-semibold">Country:</span> {viewRow.country}</p>
              <p><span className="font-semibold">Pincode:</span> {viewRow.pincode ?? "—"}</p>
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
            <DialogTitle>Delete location?</DialogTitle>
            <DialogDescription>This will permanently delete {deleteRow?.city}. This cannot be undone.</DialogDescription>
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
