"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type VerificationRequestResult = { ok: true } | { ok: false; message: string };

const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Owner asks the WorkBridge team to verify their business (database enforces every rule). */
export async function requestVerification(gst?: string): Promise<VerificationRequestResult> {
  const clean = (gst ?? "").trim().toUpperCase();
  if (clean && !GSTIN.test(clean)) {
    return { ok: false, message: "Enter a valid 15-character GSTIN, e.g. 27AAPFU0939F1ZV." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("request_verification", { p_gst: clean || null });
  if (error) {
    const msg = error.message.includes("Complete your profile")
      ? "Complete your profile before requesting verification."
      : error.message.includes("GSTIN")
        ? "Enter a valid 15-character GSTIN."
        : "We couldn't send your request. Please try again.";
    return { ok: false, message: msg };
  }
  revalidatePath("/company", "layout");
  revalidatePath("/contractor", "layout");
  return { ok: true };
}
