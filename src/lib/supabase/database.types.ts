/**
 * Database Types — Generated from Supabase schema (001_initial_schema)
 * Keep in sync with supabase/migrations/20250917000001_initial_schema.sql
 * Run `supabase gen types typescript` when remote DB is available to regenerate.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// Enums
export type UserRole = "company" | "contractor" | "admin";
export type EntityStatus = "active" | "suspended" | "archived";
export type VerificationStatus = "unverified" | "pending" | "verified";
export type RequirementStatus = "draft" | "published" | "closed" | "expired";
export type RequirementSource = "company" | "admin";
export type EnquiryStatus = "new" | "contacted" | "in_progress" | "closed";
export type ClaimStatus = "pending" | "approved" | "rejected" | "cancelled";
export type ClaimProfileType = "company" | "contractor";
export type NotificationType =
  | "new_enquiry"
  | "requirement_published"
  | "profile_claimed"
  | "profile_verified"
  | "system"
  | "enquiry_reply"
  | "enquiry_status";
export type NotificationEntityType = "company" | "contractor" | "requirement" | "enquiry" | "profile_claim";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          phone: string | null;
          full_name: string | null;
          email: string | null;
          role: UserRole | null;
          avatar_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          phone?: string | null;
          full_name?: string | null;
          email?: string | null;
          role?: UserRole | null;
          avatar_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          phone?: string | null;
          full_name?: string | null;
          email?: string | null;
          role?: UserRole | null;
          avatar_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      locations: {
        Row: {
          id: string;
          city: string;
          state: string | null;
          country: string;
          pincode: string | null;
          latitude: number | null;
          longitude: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          city: string;
          state?: string | null;
          country?: string;
          pincode?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          city?: string;
          state?: string | null;
          country?: string;
          pincode?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          icon: string | null;
          image_url: string | null;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug?: string;
          description?: string | null;
          icon?: string | null;
          image_url?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          icon?: string | null;
          image_url?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      companies: {
        Row: {
          id: string;
          name: string;
          slug: string | null;
          description: string | null;
          logo_url: string | null;
          cover_image_url: string | null;
          banner_step_done: boolean;
          phone: string | null;
          email: string | null;
          website: string | null;
          address: string | null;
          city: string | null;
          state: string | null;
          pincode: string | null;
          location_id: string | null;
          status: EntityStatus;
          verification_status: VerificationStatus;
          claimed_by: string | null;
          claimed_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          industry: string | null;
          employee_count: string | null;
          gst: string | null;
          verification_requested_at: string | null;
          verification_note: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          slug?: string | null;
          description?: string | null;
          logo_url?: string | null;
          cover_image_url?: string | null;
          banner_step_done?: boolean;
          phone?: string | null;
          email?: string | null;
          website?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          pincode?: string | null;
          location_id?: string | null;
          status?: EntityStatus;
          verification_status?: VerificationStatus;
          claimed_by?: string | null;
          claimed_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          industry?: string | null;
          employee_count?: string | null;
          gst?: string | null;
          verification_requested_at?: string | null;
          verification_note?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string | null;
          description?: string | null;
          logo_url?: string | null;
          cover_image_url?: string | null;
          banner_step_done?: boolean;
          phone?: string | null;
          email?: string | null;
          website?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          pincode?: string | null;
          location_id?: string | null;
          status?: EntityStatus;
          verification_status?: VerificationStatus;
          claimed_by?: string | null;
          claimed_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          industry?: string | null;
          employee_count?: string | null;
          gst?: string | null;
          verification_requested_at?: string | null;
          verification_note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "companies_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "companies_claimed_by_fkey";
            columns: ["claimed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      contractors: {
        Row: {
          id: string;
          business_name: string;
          slug: string | null;
          description: string | null;
          logo_url: string | null;
          cover_image_url: string | null;
          banner_step_done: boolean;
          phone: string | null;
          email: string | null;
          website: string | null;
          address: string | null;
          city: string | null;
          state: string | null;
          pincode: string | null;
          location_id: string | null;
          status: EntityStatus;
          verification_status: VerificationStatus;
          claimed_by: string | null;
          claimed_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          worker_capacity: number | null;
          experience_years: number | null;
          industries_served: string[] | null;
          service_cities: string[];
          gst: string | null;
          verification_requested_at: string | null;
          verification_note: string | null;
        };
        Insert: {
          id?: string;
          business_name: string;
          slug?: string | null;
          description?: string | null;
          logo_url?: string | null;
          cover_image_url?: string | null;
          banner_step_done?: boolean;
          phone?: string | null;
          email?: string | null;
          website?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          pincode?: string | null;
          location_id?: string | null;
          status?: EntityStatus;
          verification_status?: VerificationStatus;
          claimed_by?: string | null;
          claimed_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          worker_capacity?: number | null;
          experience_years?: number | null;
          industries_served?: string[] | null;
          service_cities?: string[];
          gst?: string | null;
          verification_requested_at?: string | null;
          verification_note?: string | null;
        };
        Update: {
          id?: string;
          business_name?: string;
          slug?: string | null;
          description?: string | null;
          logo_url?: string | null;
          cover_image_url?: string | null;
          banner_step_done?: boolean;
          phone?: string | null;
          email?: string | null;
          website?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          pincode?: string | null;
          location_id?: string | null;
          status?: EntityStatus;
          verification_status?: VerificationStatus;
          claimed_by?: string | null;
          claimed_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          worker_capacity?: number | null;
          experience_years?: number | null;
          industries_served?: string[] | null;
          service_cities?: string[];
          gst?: string | null;
          verification_requested_at?: string | null;
          verification_note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "contractors_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          }
        ];
      };
      contractor_categories: {
        Row: {
          contractor_id: string;
          category_id: string;
          created_at: string;
        };
        Insert: {
          contractor_id: string;
          category_id: string;
          created_at?: string;
        };
        Update: {
          contractor_id?: string;
          category_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contractor_categories_contractor_id_fkey";
            columns: ["contractor_id"];
            isOneToOne: false;
            referencedRelation: "contractors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contractor_categories_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          }
        ];
      };
      company_categories: {
        Row: {
          company_id: string;
          category_id: string;
          created_at: string;
        };
        Insert: {
          company_id: string;
          category_id: string;
          created_at?: string;
        };
        Update: {
          company_id?: string;
          category_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "company_categories_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "company_categories_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          }
        ];
      };
      requirements: {
        Row: {
          id: string;
          company_id: string;
          title: string;
          description: string | null;
          category_id: string | null;
          location_id: string | null;
          quantity: number | null;
          unit: string | null;
          start_date: string | null;
          duration: string | null;
          contact_name: string | null;
          contact_phone: string | null;
          contact_email: string | null;
          status: RequirementStatus;
          source: RequirementSource;
          created_by: string | null;
          published_at: string | null;
          expires_at: string | null;
          created_at: string;
          updated_at: string;
          location_text: string | null;
        };
        Insert: {
          id?: string;
          company_id: string;
          title: string;
          description?: string | null;
          category_id?: string | null;
          location_id?: string | null;
          quantity?: number | null;
          unit?: string | null;
          start_date?: string | null;
          duration?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          contact_email?: string | null;
          status?: RequirementStatus;
          source?: RequirementSource;
          created_by?: string | null;
          published_at?: string | null;
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
          location_text?: string | null;
        };
        Update: {
          id?: string;
          company_id?: string;
          title?: string;
          description?: string | null;
          category_id?: string | null;
          location_id?: string | null;
          quantity?: number | null;
          unit?: string | null;
          start_date?: string | null;
          duration?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          contact_email?: string | null;
          status?: RequirementStatus;
          source?: RequirementSource;
          created_by?: string | null;
          published_at?: string | null;
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
          location_text?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "requirements_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          }
        ];
      };
      enquiries: {
        Row: {
          id: string;
          requirement_id: string | null;
          company_id: string | null;
          contractor_id: string | null;
          initiated_by: string;
          message: string;
          status: EnquiryStatus;
          created_at: string;
          updated_at: string;
          last_message_at: string | null;
        };
        Insert: {
          id?: string;
          requirement_id?: string | null;
          company_id?: string | null;
          contractor_id?: string | null;
          initiated_by: string;
          message: string;
          status?: EnquiryStatus;
          created_at?: string;
          updated_at?: string;
          last_message_at?: string | null;
        };
        Update: {
          id?: string;
          requirement_id?: string | null;
          company_id?: string | null;
          contractor_id?: string | null;
          initiated_by?: string;
          message?: string;
          status?: EnquiryStatus;
          created_at?: string;
          updated_at?: string;
          last_message_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "enquiries_initiated_by_fkey";
            columns: ["initiated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      profile_claims: {
        Row: {
          id: string;
          profile_type: ClaimProfileType;
          profile_id: string;
          claimant_user_id: string;
          phone: string;
          status: ClaimStatus;
          claimed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_type: ClaimProfileType;
          profile_id: string;
          claimant_user_id: string;
          phone: string;
          status?: ClaimStatus;
          claimed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_type?: ClaimProfileType;
          profile_id?: string;
          claimant_user_id?: string;
          phone?: string;
          status?: ClaimStatus;
          claimed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_claims_claimant_user_id_fkey";
            columns: ["claimant_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      claim_invites: {
        Row: {
          id: string;
          contractor_id: string | null;
          company_id: string | null;
          token_hash: string;
          created_by: string | null;
          created_at: string;
          expires_at: string;
          used_at: string | null;
          used_by: string | null;
          revoked_at: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: NotificationType;
          title: string;
          message: string | null;
          entity_type: NotificationEntityType | null;
          entity_id: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: NotificationType;
          title: string;
          message?: string | null;
          entity_type?: NotificationEntityType | null;
          entity_id?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: NotificationType;
          title?: string;
          message?: string | null;
          entity_type?: NotificationEntityType | null;
          entity_id?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      contact_messages: {
        Row: {
          id: string;
          name: string;
          email: string;
          phone: string | null;
          sender_role: string;
          subject: string;
          message: string;
          status: string;
          user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          phone?: string | null;
          sender_role?: string;
          subject: string;
          message: string;
          status?: string;
          user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          phone?: string | null;
          sender_role?: string;
          subject?: string;
          message?: string;
          status?: string;
          user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      enquiry_messages: {
        Row: { id: string; enquiry_id: string; sender_id: string; body: string; created_at: string };
        Insert: { id?: string; enquiry_id: string; sender_id?: string; body: string; created_at?: string };
        Update: { id?: string; enquiry_id?: string; sender_id?: string; body?: string; created_at?: string };
        Relationships: [
          { foreignKeyName: "enquiry_messages_enquiry_id_fkey"; columns: ["enquiry_id"]; isOneToOne: false; referencedRelation: "enquiries"; referencedColumns: ["id"] },
          { foreignKeyName: "enquiry_messages_sender_id_fkey"; columns: ["sender_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }
        ];
      };
      company_contacts: {
        Row: {
          company_id: string;
          contact_name: string | null;
          phone: string | null;
          email: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          contact_name?: string | null;
          phone?: string | null;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          contact_name?: string | null;
          phone?: string | null;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "company_contacts_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          }
        ];
      };
      contractor_contacts: {
        Row: {
          contractor_id: string;
          contact_name: string | null;
          phone: string | null;
          email: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          contractor_id: string;
          contact_name?: string | null;
          phone?: string | null;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          contractor_id?: string;
          contact_name?: string | null;
          phone?: string | null;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contractor_contacts_contractor_id_fkey";
            columns: ["contractor_id"];
            isOneToOne: true;
            referencedRelation: "contractors";
            referencedColumns: ["id"];
          }
        ];
      };
      requirement_contacts: {
        Row: {
          requirement_id: string;
          contact_name: string | null;
          phone: string | null;
          email: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          requirement_id: string;
          contact_name?: string | null;
          phone?: string | null;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          requirement_id?: string;
          contact_name?: string | null;
          phone?: string | null;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "requirement_contacts_requirement_id_fkey";
            columns: ["requirement_id"];
            isOneToOne: true;
            referencedRelation: "requirements";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_enquiry_party: {
        Args: { p_enquiry_id: string; uid?: string };
        Returns: boolean;
      };
      request_verification: {
        Args: { p_gst?: string | null };
        Returns: string;
      };
      create_contractor_claim_invite: {
        Args: { p_contractor_id: string };
        Returns: string;
      };
      get_claim_invite: {
        Args: { p_token: string };
        Returns: { status: string; kind: "company" | "contractor" | null; listing_id: string | null; business_name: string | null; city: string | null }[];
      };
      find_similar_listings: {
        Args: { p_kind: string; p_name: string; p_city: string | null };
        Returns: { id: string; name: string; city: string | null }[];
      };
      request_listing_claim: {
        Args: { p_kind: string; p_listing_id: string; p_phone: string };
        Returns: string;
      };
      my_listing_claim: {
        Args: Record<string, never>;
        Returns: {
          id: string; kind: "company" | "contractor"; listing_id: string; business_name: string | null; city: string | null;
          phone: string; status: "pending" | "rejected"; created_at: string;
        }[];
      };
      cancel_my_listing_claim: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      merge_listings: {
        Args: { p_kind: string; p_team_id: string; p_owner_listing_id: string };
        Returns: undefined;
      };
      approve_listing_claim: {
        Args: { p_claim_id: string };
        Returns: undefined;
      };
      reject_listing_claim: {
        Args: { p_claim_id: string };
        Returns: undefined;
      };
      create_company_claim_invite: {
        Args: { p_company_id: string };
        Returns: string;
      };
      redeem_claim_invite: {
        Args: { p_token: string };
        Returns: string;
      };
      contact_for: {
        Args: { p_kind: string; p_id: string; p_reveal?: boolean };
        Returns: Json;
      };
      admin_contact_view_stats: {
        Args: { p_days?: number };
        Returns: {
          viewer_id: string;
          email: string | null;
          role: string | null;
          business_name: string | null;
          last_24h: number;
          in_period: number;
          last_view_at: string;
        }[];
      };
      has_complete_profile: {
        Args: { uid?: string };
        Returns: boolean;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_company_owner: {
        Args: { company_id: string };
        Returns: boolean;
      };
      is_contractor_owner: {
        Args: { contractor_id: string };
        Returns: boolean;
      };
      handle_updated_at: {
        Args: Record<string, never>;
        Returns: unknown;
      };
    };
    Enums: {
      user_role: UserRole;
      entity_status: EntityStatus;
      verification_status: VerificationStatus;
      requirement_status: RequirementStatus;
      requirement_source: RequirementSource;
      enquiry_status: EnquiryStatus;
      claim_status: ClaimStatus;
      claim_profile_type: ClaimProfileType;
      notification_type: NotificationType;
      notification_entity_type: NotificationEntityType;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

// Helpers for app code
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];
