"use client";

import { useMemo, useState } from "react";
import { ArrowDown, Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SearchBar } from "@/components/ui/search-bar";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

export type MergeListing = { id: string; name: string; city: string | null };

const FILLER = new Set([
  "ms", "the", "and", "pvt", "private", "ltd", "limited", "llp", "co", "company", "corp", "corporation", "inc", "enterprise",
  "enterprises", "service", "services", "solution", "solutions", "agency", "agencies", "group", "india", "industries", "industry",
  "traders", "trading",
]);

/** Same idea as listing_name_key() in the database: "M/s Radhe Enterprises Pvt Ltd" → ["radhe"] */
function nameWords(name: string): string[] {
  return name.toLowerCase().replace(/&/g, " ").split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !FILLER.has(w));
}

/** Higher = more likely the same business: shared name words, plus same city. */
function likeness(a: MergeListing, b: MergeListing): number {
  const wa = new Set(nameWords(a.name));
  const shared = nameWords(b.name).filter((w) => wa.has(w)).length;
  const sameCity = !!a.city && a.city.toLowerCase() === (b.city ?? "").toLowerCase();
  return shared * 2 + (sameCity ? 1 : 0);
}

/**
 * Admin: merge an owner's own (self-registered) listing into the team-added duplicate.
 * The team listing stays; the owner takes it over and their own listing is removed.
 */
export function MergeDialog({
  kind,
  source,
  teamListings,
  onClose,
  onMerged,
}: {
  kind: "company" | "contractor";
  source: MergeListing | null;
  teamListings: MergeListing[];
  onClose: () => void;
  onMerged: () => void;
}) {
  const [q, setQ] = useState("");
  const [target, setTarget] = useState<MergeListing | null>(null);
  const [merging, setMerging] = useState(false);

  const options = useMemo(() => {
    if (!source) return [];
    const query = q.trim().toLowerCase();
    return teamListings
      .filter((t) => !query || `${t.name} ${t.city ?? ""}`.toLowerCase().includes(query))
      .map((t) => ({ t, score: likeness(source, t) }))
      .sort((a, b) => b.score - a.score || a.t.name.localeCompare(b.t.name))
      .slice(0, 30);
  }, [q, source, teamListings]);

  async function merge() {
    if (!source || !target) return;
    setMerging(true);
    const { error } = await createClient().rpc("merge_listings", { p_kind: kind, p_team_id: target.id, p_owner_listing_id: source.id });
    setMerging(false);
    if (error) {
      toast.error(friendlyError(error));
      return;
    }
    toast.success(`Merged. ${target.name} now belongs to the owner.`);
    onMerged();
    onClose();
  }

  return (
    <Dialog open={!!source} onOpenChange={(o) => !o && !merging && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>Merge duplicate listing</DialogTitle>
          <DialogDescription>
            Pick the listing your team added for this business. The owner takes over your listing, their own details are copied onto it (yours
            fill any gaps), their enquiries and {kind === "company" ? "job posts" : "services"} move over, and their separate listing is deleted.
          </DialogDescription>
        </DialogHeader>

        {!target ? (
          <div className="space-y-3">
            <p className="text-sm text-ink-soft">
              Owner&apos;s listing: <span className="font-semibold text-ink">{source?.name}</span>
              {source?.city ? ` · ${source.city}` : ""}
            </p>
            <SearchBar value={q} onChange={setQ} placeholder="Search your team listings…" />
            {options.length === 0 ? (
              <p className="rounded-2xl bg-paper p-4 text-sm text-ink-mute">No team-listed {kind === "company" ? "companies" : "contractors"} without an owner{q ? " match this search" : ""}.</p>
            ) : (
              <ul className="max-h-80 space-y-1.5 overflow-auto">
                {options.map(({ t, score }) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => setTarget(t)}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-left hover:border-brand-600"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-ink">{t.name}</span>
                        <span className="flex items-center gap-1 text-xs text-ink-mute"><MapPin size={12} aria-hidden="true" /> {t.city ?? "—"}</span>
                      </span>
                      {score >= 2 && <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">Likely match</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-stone-200 p-4 text-sm">
              <p className="text-ink-mute">Remove (owner&apos;s own listing)</p>
              <p className="font-semibold text-ink">{source?.name} <span className="font-normal text-ink-mute">· {source?.city ?? "—"}</span></p>
              <ArrowDown className="my-2 h-4 w-4 text-ink-mute" aria-hidden="true" />
              <p className="text-ink-mute">Keep (your listing, owner takes it over)</p>
              <p className="font-semibold text-ink">{target.name} <span className="font-normal text-ink-mute">· {target.city ?? "—"}</span></p>
            </div>
            <p className="text-sm text-ink-soft">This can&apos;t be undone.</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setTarget(null)} disabled={merging}>Back</Button>
              <Button variant="destructive" onClick={() => void merge()} disabled={merging}>
                {merging ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {merging ? "Merging…" : "Merge listings"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
