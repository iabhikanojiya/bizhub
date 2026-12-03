"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ClipboardList, Contact, Loader2, Send, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/layout/page-parts";
import { FormAlert, FormSection } from "@/components/forms/form-parts";
import { CATEGORIES, CONTRACT_DURATIONS, LOCATIONS } from "@/lib/constants";
import { requirementSchema, type RequirementFormValues } from "@/schemas";
import { createRequirement } from "./actions";

type City = (typeof LOCATIONS)[number];

export default function RequirementForm({
  companyName,
  defaultCity,
  defaultContact,
}: {
  companyName: string;
  defaultCity: string;
  defaultContact: { name: string; phone: string; email: string };
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<{ message: string; profileHref?: string } | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RequirementFormValues>({
    resolver: zodResolver(requirementSchema),
    defaultValues: {
      title: "",
      category: "",
      description: "",
      location: (LOCATIONS as readonly string[]).includes(defaultCity) ? (defaultCity as City) : undefined,
      workersRequired: 10,
      contractDuration: "",
      startDate: "",
      contactName: defaultContact.name,
      contactPhone: defaultContact.phone,
      contactEmail: defaultContact.email,
    },
  });

  const submit = (publish: boolean) =>
    handleSubmit((values) => {
      setError(null);
      startTransition(async () => {
        const res = await createRequirement(values, publish);
        if (!res.ok) {
          setError({ message: res.message, profileHref: res.profileHref });
          toast.error(res.message);
          return;
        }
        toast.success(publish ? "Requirement published — contractors can now see it" : "Draft saved");
        router.push("/company/requirements");
      });
    })();

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow="Post a requirement"
        title="What manpower do you need?"
        description={`Posting as ${companyName}. Contractors offering this service in your city can view it and contact your HR directly.`}
      />

      <form onSubmit={(e) => e.preventDefault()} className="space-y-5" noValidate>
        {error && (
          <FormAlert>
            {error.message}{" "}
            {error.profileHref && (
              <Link href={error.profileHref} className="font-semibold underline">
                Complete profile
              </Link>
            )}
          </FormAlert>
        )}

        <FormSection title="The job" description="A clear title gets more relevant enquiries." icon={<ClipboardList size={20} />}>
          <Field label="Title" required error={errors.title?.message} className="sm:col-span-2" hint="e.g. Packing helpers for snacks unit — 2 shifts">
            <Input {...register("title")} placeholder="What work, where, which shift" />
          </Field>
          <Field label="Service needed" required error={errors.category?.message}>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <Select value={field.value || undefined} onValueChange={field.onChange}>
                  <SelectTrigger aria-label="Service needed" onBlur={field.onBlur}>
                    <SelectValue placeholder="Select service" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field label="City" required error={errors.location?.message}>
            <Controller
              control={control}
              name="location"
              render={({ field }) => (
                <Select value={field.value || undefined} onValueChange={field.onChange}>
                  <SelectTrigger aria-label="City" onBlur={field.onBlur}>
                    <SelectValue placeholder="Select city" />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCATIONS.map((l) => (
                      <SelectItem key={l} value={l}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field
            label="Job details"
            required
            error={errors.description?.message}
            className="sm:col-span-2"
            hint="Shift timings, skills, wages or benefits, PF/ESIC, accommodation, safety requirements…"
          >
            <Textarea {...register("description")} rows={5} placeholder="Describe the work so contractors can quote accurately" />
          </Field>
        </FormSection>

        <FormSection title="Workers & timing" icon={<Users size={20} />}>
          <Field label="Workers needed" required error={errors.workersRequired?.message}>
            <Input type="number" min={1} inputMode="numeric" {...register("workersRequired", { valueAsNumber: true })} />
          </Field>
          <Field label="Contract duration" required error={errors.contractDuration?.message}>
            <Controller
              control={control}
              name="contractDuration"
              render={({ field }) => (
                <Select value={field.value || undefined} onValueChange={field.onChange}>
                  <SelectTrigger aria-label="Contract duration" onBlur={field.onBlur}>
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    {CONTRACT_DURATIONS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field label="Start date" required error={errors.startDate?.message}>
            <Input type="date" min={today} {...register("startDate")} />
          </Field>
        </FormSection>

        <FormSection
          title="HR / contact person for this post"
          description="Pre-filled from your profile. Change it if someone else handles this hiring."
          icon={<Contact size={20} />}
          privateNote="Only signed-in members with complete profiles"
        >
          <Field label="Contact person name" required error={errors.contactName?.message} className="sm:col-span-2">
            <Input {...register("contactName")} autoComplete="name" />
          </Field>
          <Field label="Phone" required error={errors.contactPhone?.message}>
            <Input {...register("contactPhone")} inputMode="tel" placeholder="98765 43210" autoComplete="tel" />
          </Field>
          <Field label="Email" error={errors.contactEmail?.message}>
            <Input type="email" {...register("contactEmail")} placeholder="hr@company.com" autoComplete="email" />
          </Field>
        </FormSection>

        <div className="sticky bottom-24 z-10 flex flex-col-reverse gap-3 rounded-3xl border border-stone-200 bg-white/90 p-4 shadow-[0_12px_40px_-16px_rgba(22,25,29,0.3)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-end lg:bottom-4">
          <Button type="button" variant="outline" size="lg" disabled={isPending} onClick={() => submit(false)}>
            Save as draft
          </Button>
          <Button type="button" variant="accent" size="lg" disabled={isPending} aria-busy={isPending} onClick={() => submit(true)}>
            {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
            {isPending ? "Publishing…" : "Publish requirement"}
          </Button>
        </div>
      </form>
    </div>
  );
}
