/**
 * Core domain types for BizHub.
 *
 * UI-facing shapes for marketplace listings. Supabase rows are mapped to these
 * interfaces in `src/lib/data/*`, so cards and pages stay independent of the schema.
 */

export type Role = "company" | "contractor" | "admin";

export type UserStatus = "active" | "invited" | "suspended";

export interface User {
  id: string;
  role: Role;
  phone: string;
  status: UserStatus;
  profileId?: string; // companyId or contractorId when claimed
  createdAt: string;
}

export type ClaimStatus = "claimed" | "unclaimed";
export type VerificationStatus = "verified" | "pending" | "unverified";

export interface Company {
  id: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  industry: string;
  description: string;
  location: string; // city
  address: string;
  website?: string;
  gst?: string;
  logo?: string;
  /** Uploaded banner photo (public URL); falls back to a stock photo when absent. */
  coverImage?: string;
  claimStatus: ClaimStatus;
  verificationStatus: VerificationStatus;
  employeeCount?: string;
  createdAt: string;
}

export interface Contractor {
  id: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  description: string;
  services: string[]; // category ids
  workerCapacity: number;
  locations: string[];
  industriesServed: string[];
  experienceYears: number;
  gst?: string;
  logo?: string;
  /** Uploaded cover photo (public URL); falls back to the main service photo when absent. */
  coverImage?: string;
  claimStatus: ClaimStatus;
  verificationStatus: VerificationStatus;
  createdAt: string;
}

export type RequirementStatus = "draft" | "published" | "closed" | "expired";
export type RequirementSource = "company" | "admin";

export interface Requirement {
  id: string;
  companyId: string;
  title: string;
  category: string;
  description: string;
  location: string;
  workersRequired: number;
  contractDuration: string;
  startDate: string;
  status: RequirementStatus;
  source: RequirementSource;
  createdAt: string;
}

export type EnquiryStatus = "new" | "contacted" | "in_progress" | "closed";

export interface Enquiry {
  id: string;
  fromUserId: string;
  fromRole: Role;
  fromName: string;
  toUserId: string;
  toName: string;
  requirementId?: string;
  subjectType: "contractor" | "company" | "requirement";
  subjectId: string;
  subjectTitle: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  /** Admin only: sent to a team-added listing nobody has claimed yet */
  awaitingOwner?: boolean;
}
