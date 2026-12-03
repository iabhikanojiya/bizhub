"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { normalizePhone, isValidPhone } from "@/lib/phone";

export type ContactState = {
  status: "idle" | "sent" | "error";
  error: string | null;
  fieldErrors: Record<string, string>;
  values?: Record<string, string>;
  attempt: number;
};

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().email("Enter a valid email").max(120),
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || isValidPhone(v), { message: "Enter a valid 10-digit mobile number, or leave it blank" }),
  role: z.enum(["company", "contractor", "other"]),
  subject: z.string().trim().min(2, "Add a short subject").max(150),
  message: z.string().trim().min(10, "Tell us a little more (at least 10 characters)").max(3000),
});

/** Saves a Contact page message for the admin (Admin → Messages). */
export async function sendContactMessage(prev: ContactState, formData: FormData): Promise<ContactState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    role: String(formData.get("role") ?? "other"),
    subject: String(formData.get("subject") ?? ""),
    message: String(formData.get("message") ?? ""),
  };

  // Honeypot: real people never fill this hidden field. Pretend success so bots move on.
  if (String(formData.get("website") ?? "").trim()) {
    return { status: "sent", error: null, fieldErrors: {}, attempt: prev.attempt + 1 };
  }

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) {
      const k = String(i.path[0]);
      if (!fieldErrors[k]) fieldErrors[k] = i.message;
    }
    return { status: "error", error: "Please fix the highlighted fields.", fieldErrors, values, attempt: prev.attempt + 1 };
  }
  const v = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { error } = await supabase.from("contact_messages").insert({
    name: v.name,
    email: v.email.toLowerCase(),
    phone: v.phone ? normalizePhone(v.phone) : null,
    sender_role: v.role,
    subject: v.subject,
    message: v.message,
    user_id: user?.id ?? null,
  });
  if (error) {
    console.error("sendContactMessage", error.message);
    const msg = error.message.includes("Too many messages")
      ? "You've sent several messages recently. Please wait a while before sending another."
      : "We couldn't send your message. Please try again.";
    return { status: "error", error: msg, fieldErrors: {}, values, attempt: prev.attempt + 1 };
  }
  return { status: "sent", error: null, fieldErrors: {}, attempt: prev.attempt + 1 };
}
