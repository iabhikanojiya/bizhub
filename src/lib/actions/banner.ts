"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMyBusiness } from "@/lib/business";
import { BANNER_BUCKETS, type BannerKind } from "@/lib/images";

export type BannerResult = { ok: true } | { ok: false; message: string };

/** The signed-in user's own business of the given kind, or null. */
async function myBusiness(kind: BannerKind) {
  const me = await getMyBusiness();
  if (kind === "company" && me.kind === "company" && me.company) return { id: me.company.id, table: "companies" as const, page: "/companies" };
  if (kind === "contractor" && me.kind === "contractor" && me.contractor) return { id: me.contractor.id, table: "contractors" as const, page: "/contractors" };
  return null;
}

/**
 * Point the signed-in user's company / contractor banner at an image they just
 * uploaded (`path`), or remove it (`null`). Older files in their folder are deleted.
 * The upload itself happens in the browser; storage RLS limits it to the owner's folder,
 * and a check constraint on cover_image_url enforces the same path format.
 */
export async function setBanner(kind: BannerKind, path: string | null): Promise<BannerResult> {
  const biz = await myBusiness(kind);
  if (!biz) return { ok: false, message: "You can only change your own business's photo." };

  if (path !== null && !new RegExp(`^${biz.id}/[A-Za-z0-9_-]{1,80}\\.(webp|jpg|jpeg|png)$`).test(path)) {
    return { ok: false, message: "That image couldn't be used. Please upload it again." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from(biz.table).update({ cover_image_url: path }).eq("id", biz.id);
  if (error) {
    console.error("setBanner", kind, error.message);
    return { ok: false, message: "We couldn't save your photo. Please try again." };
  }

  // Best-effort cleanup of replaced / removed files.
  const bucket = supabase.storage.from(BANNER_BUCKETS[kind]);
  const { data: files } = await bucket.list(biz.id, { limit: 100 });
  const stale = (files ?? []).map((f) => `${biz.id}/${f.name}`).filter((p) => p !== path);
  if (stale.length) {
    const { error: rmError } = await bucket.remove(stale);
    if (rmError) console.error("setBanner cleanup", rmError.message);
  }

  revalidatePath(biz.page);
  revalidatePath(`${biz.page}/${biz.id}`);
  revalidatePath(`/${kind}`, "layout");
  revalidatePath("/");
  return { ok: true };
}

/** Onboarding: finish (or skip) the optional cover-photo step and go to the next step. */
export async function finishBannerStep(): Promise<void> {
  const me = await getMyBusiness();
  const supabase = await createClient();
  if (me.kind === "company" && me.company) {
    await supabase.from("companies").update({ banner_step_done: true }).eq("id", me.company.id);
  } else if (me.kind === "contractor" && me.contractor) {
    await supabase.from("contractors").update({ banner_step_done: true }).eq("id", me.contractor.id);
  }
  redirect("/onboarding");
}
