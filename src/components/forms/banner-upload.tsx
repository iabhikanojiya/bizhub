"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormSection } from "@/components/forms/form-parts";
import { createClient } from "@/lib/supabase/client";
import { BANNER_BUCKETS, type BannerKind } from "@/lib/images";
import { setBanner } from "@/lib/actions/banner";

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ACCEPTED = ACCEPTED_IMAGE_TYPES;
const MAX_INPUT_BYTES = 15 * 1024 * 1024; // before resizing
const MAX_WIDTH = 1600;
const MAX_HEIGHT = 1000;

/** Scale the photo down in the browser (keeps uploads small) and re-encode as WebP, or JPEG if WebP isn't supported. */
export async function resizeImage(file: File): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width, MAX_HEIGHT / bitmap.height);
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const encode = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.85));
  const webp = await encode("image/webp");
  if (webp && webp.type === "image/webp") return { blob: webp, ext: "webp" };
  const jpg = await encode("image/jpeg");
  if (!jpg) throw new Error("encode failed");
  return { blob: jpg, ext: "jpg" };
}

const COPY: Record<BannerKind, { title: string; description: string; fallbackNote: string }> = {
  company: {
    title: "Company banner",
    description: "A photo of your plant, office or team. It appears at the top of your card in the company directory and on your company page.",
    fallbackNote: "Default photo: shown until you upload your own",
  },
  contractor: {
    title: "Cover photo",
    description: "A photo of your team or work site. It appears at the top of your card in the contractor directory and on your business page.",
    fallbackNote: "Default photo for your main service",
  },
};

export function BannerUpload({
  kind,
  ownerId,
  name,
  currentUrl,
  fallback,
  bare = false,
}: {
  kind: BannerKind;
  /** Company / contractor id: uploads go to "<id>/<file>". */
  ownerId: string;
  name: string;
  currentUrl?: string;
  /** What the card shows when nothing is uploaded (stock or service photo). */
  fallback?: { src: string; alt: string };
  /** Without the section card and heading (used inside onboarding). */
  bare?: boolean;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | undefined>(currentUrl);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const copy = COPY[kind];
  const bucket = BANNER_BUCKETS[kind];

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) return toast.error("Please choose a JPG, PNG or WebP image.");
    if (file.size > MAX_INPUT_BYTES) return toast.error("That image is larger than 15 MB. Please choose a smaller one.");

    setBusy("upload");
    try {
      const { blob, ext } = await resizeImage(file);
      const path = `${ownerId}/${Date.now()}.${ext}`;
      const supabase = createClient();
      const { error } = await supabase.storage
        .from(bucket)
        .upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
      if (error) throw new Error(error.message);

      const res = await setBanner(kind, path);
      if (!res.ok) {
        await supabase.storage.from(bucket).remove([path]);
        toast.error(res.message);
        return;
      }
      setPreview(URL.createObjectURL(blob));
      toast.success("Photo updated");
      router.refresh();
    } catch (e) {
      console.error("banner upload", e);
      toast.error("We couldn't upload that image. Please try another one.");
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  async function onRemove() {
    setBusy("remove");
    const res = await setBanner(kind, null);
    setBusy(null);
    if (!res.ok) return toast.error(res.message);
    setPreview(undefined);
    toast.success(fallback ? "Photo removed: the default photo is shown again" : "Photo removed");
    router.refresh();
  }

  const shown = preview ?? fallback?.src;

  const card = (
    <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={!!busy}
        className="group relative block h-44 w-full bg-cream"
        aria-label={preview ? "Replace photo" : "Upload a photo"}
      >
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob / storage / static preview
          <img src={shown} alt={preview ? `${name} photo preview` : (fallback?.alt ?? "")} className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm text-ink-mute">
            <ImagePlus size={28} aria-hidden="true" />
            No photo yet
          </span>
        )}
        {!preview && shown && (
          <span className="absolute inset-x-3 bottom-3 rounded-full bg-ink/75 px-3 py-1.5 text-center text-xs font-semibold text-white backdrop-blur">
            {copy.fallbackNote}
          </span>
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-ink/0 text-sm font-semibold text-white opacity-0 transition group-hover:bg-ink/40 group-hover:opacity-100">
          <Upload size={18} className="mr-1.5" aria-hidden="true" /> {preview ? "Replace" : "Upload"}
        </span>
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Loader2 className="animate-spin text-ink" size={26} aria-label="Working" />
          </span>
        )}
      </button>
      <div className="px-4 py-3">
        <p className="truncate font-display text-[15px] font-semibold text-ink">{name || "Your business"}</p>
        <p className="text-xs text-ink-mute">Card preview</p>
      </div>
    </div>
  );

  const controls = (
    <div className="space-y-3">
      <input
        ref={input}
        type="file"
        accept={ACCEPTED.join(",")}
        className="sr-only"
        aria-label="Choose photo"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => input.current?.click()} disabled={!!busy}>
          {busy === "upload" ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} />}
          {preview ? "Change photo" : "Upload your own photo"}
        </Button>
        {preview && (
          <Button type="button" variant="ghost" onClick={onRemove} disabled={!!busy}>
            {busy === "remove" ? <Loader2 className="animate-spin" size={16} /> : <Trash2 size={16} />}
            {fallback ? "Use default photo" : "Remove"}
          </Button>
        )}
      </div>
      <ul className="space-y-1 text-[13px] leading-relaxed text-ink-mute">
        <li>Landscape photos work best, about 1600 × 800 px.</li>
        <li>JPG, PNG or WebP. Large photos are resized automatically.</li>
        <li>The edges may be trimmed to fit the card, so keep the subject in the middle.</li>
        {!bare && <li>Saved as soon as it uploads, separately from the form below.</li>}
      </ul>
    </div>
  );

  if (bare) {
    return (
      <div className="space-y-5">
        {card}
        {controls}
      </div>
    );
  }

  return (
    <FormSection title={copy.title} description={copy.description} icon={<ImagePlus size={20} />}>
      <div className="sm:col-span-2">
        <div className="grid gap-5 sm:grid-cols-[minmax(0,340px)_1fr] sm:items-center">
          {card}
          {controls}
        </div>
      </div>
    </FormSection>
  );
}
