import { z } from "zod";
import { CATEGORIES, INDUSTRIES, LOCATIONS } from "@/lib/constants";
import { isValidPhone } from "@/lib/phone";

const phoneField = z
  .string()
  .trim()
  .refine((v) => isValidPhone(v), { message: "Enter a valid 10-digit Indian mobile number" });
const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

export const requirementSchema = z.object({
  title: z.string().trim().min(8, "Title must be at least 8 characters").max(120),
  category: z.string().min(1, "Select a service category"),
  description: z.string().trim().min(30, "Describe the work in at least 30 characters").max(2000),
  location: z.enum(LOCATIONS, { error: "Select a city" }),
  workersRequired: z.number({ error: "Enter number of workers" }).int().min(1, "At least 1 worker").max(5000),
  contractDuration: z.string().min(1, "Select contract duration"),
  startDate: z.string().min(1, "Select a start date"),
  contactName: z.string().trim().min(2, "Enter the HR / contact person's name").max(80),
  contactPhone: phoneField,
  contactEmail: z.string().trim().email("Enter a valid email").max(120).optional().or(z.literal("")),
});

export type RequirementFormValues = z.infer<typeof requirementSchema>;

export const enquirySchema = z.object({
  message: z.string().min(10, "Message must be at least 10 characters").max(1000),
});

export type EnquiryFormValues = z.infer<typeof enquirySchema>;

export const onboardingSchema = z.object({
  role: z.enum(["company", "contractor"], { error: "Choose Company or Contractor" }),
  businessName: z.string().trim().min(2, "Business name is required").max(120),
  city: z.enum(LOCATIONS, { error: "Select a city" }),
});

export type OnboardingValues = z.infer<typeof onboardingSchema>;

export const companyProfileSchema = z.object({
  name: z.string().trim().min(2, "Company name is required").max(120),
  industry: z.enum(INDUSTRIES, { error: "Select your industry" }),
  city: z.enum(LOCATIONS, { error: "Select a city" }),
  contactName: z.string().trim().min(2, "Enter the HR / contact person's name").max(80),
  phone: phoneField,
  email: z.string().trim().email("Enter a valid email").max(120),
  address: optionalText(300),
  website: optionalText(200),
  employeeCount: optionalText(40),
  gst: optionalText(20),
  description: optionalText(2000),
});

export type CompanyProfileValues = z.infer<typeof companyProfileSchema>;

const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [string, ...string[]];

export const contractorProfileSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required").max(120),
  city: z.enum(LOCATIONS, { error: "Select your base city" }),
  services: z.array(z.enum(CATEGORY_IDS)).min(1, "Pick at least one service you offer"),
  serviceCities: z.array(z.enum(LOCATIONS)).min(1, "Pick at least one city you can supply to"),
  workerCapacity: z.number({ error: "Enter how many workers you can supply" }).int().min(1, "At least 1 worker").max(100000),
  contactName: z.string().trim().min(2, "Enter the contact person's name").max(80),
  phone: phoneField,
  email: z.string().trim().email("Enter a valid email").max(120).optional().or(z.literal("")),
  experienceYears: z.number().int().min(0).max(80).optional(),
  industriesServed: z.array(z.enum(INDUSTRIES)).optional(),
  address: optionalText(300),
  gst: optionalText(20),
  description: optionalText(2000),
});

export type ContractorProfileValues = z.infer<typeof contractorProfileSchema>;
