export type NavIconName =
  | "LayoutDashboard"
  | "Users"
  | "FileText"
  | "PlusCircle"
  | "Inbox"
  | "User"
  | "Building2"
  | "Briefcase"
  | "ShieldCheck"
  | "Tags"
  | "MapPin"
  | "Settings"
  | "ClipboardList"
  | "Mail"
  | "Eye"
  | "Link2";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconName;
}

export const companyNav: NavItem[] = [
  { href: "/company", label: "Home", icon: "LayoutDashboard" },
  { href: "/company/contractors", label: "Contractors", icon: "Users" },
  { href: "/company/requirements/new", label: "+ Post", icon: "PlusCircle" },
  { href: "/company/enquiries", label: "Enquiries", icon: "Inbox" },
  { href: "/company/profile", label: "Profile", icon: "User" },
];

export const companySidebar: NavItem[] = [
  { href: "/company", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/company/contractors", label: "Find Contractors", icon: "Users" },
  { href: "/company/requirements", label: "My Requirements", icon: "FileText" },
  { href: "/company/requirements/new", label: "Post Requirement", icon: "PlusCircle" },
  { href: "/company/enquiries", label: "Enquiries", icon: "Inbox" },
  { href: "/company/profile", label: "Company Profile", icon: "Building2" },
];

export const contractorNav: NavItem[] = [
  { href: "/contractor", label: "Home", icon: "LayoutDashboard" },
  { href: "/contractor/opportunities", label: "Jobs", icon: "Briefcase" },
  { href: "/contractor/companies", label: "Companies", icon: "Building2" },
  { href: "/contractor/enquiries", label: "Enquiries", icon: "Inbox" },
  { href: "/contractor/profile", label: "Profile", icon: "User" },
];

export const contractorSidebar: NavItem[] = [
  { href: "/contractor", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/contractor/opportunities", label: "Opportunities", icon: "Briefcase" },
  { href: "/contractor/companies", label: "Find Companies", icon: "Building2" },
  { href: "/contractor/enquiries", label: "Enquiries", icon: "Inbox" },
  { href: "/contractor/profile", label: "Business Profile", icon: "User" },
];

/** Admin bottom bar on phones: the four busiest pages; the rest go in "More". */
export const adminNav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "LayoutDashboard" },
  { href: "/admin/companies", label: "Companies", icon: "Building2" },
  { href: "/admin/contractors", label: "Contractors", icon: "Users" },
  { href: "/admin/verification", label: "Verify", icon: "ShieldCheck" },
];

export const adminSidebar: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "LayoutDashboard" },
  { href: "/admin/companies", label: "Companies", icon: "Building2" },
  { href: "/admin/contractors", label: "Contractors", icon: "Users" },
  { href: "/admin/requirements", label: "Requirements", icon: "FileText" },
  { href: "/admin/enquiries", label: "Enquiries", icon: "Inbox" },
  { href: "/admin/messages", label: "Messages", icon: "Mail" },
  { href: "/admin/contact-views", label: "Contact views", icon: "Eye" },
  { href: "/admin/verification", label: "Verification", icon: "ShieldCheck" },
  { href: "/admin/claims", label: "Claim requests", icon: "ClipboardList" },
  { href: "/admin/claim-links", label: "Claim links", icon: "Link2" },
  { href: "/admin/categories", label: "Categories", icon: "Tags" },
  { href: "/admin/locations", label: "Locations", icon: "MapPin" },
  { href: "/admin/settings", label: "Settings", icon: "Settings" },
];

export const adminMoreNav: NavItem[] = adminSidebar.filter((i) => !adminNav.some((n) => n.href === i.href));
