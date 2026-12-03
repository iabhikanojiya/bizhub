export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // This layout wraps ALL /admin routes, including /admin/login.
  // Authentication is handled by the (protected) sub-layout for actual admin pages
  // and by middleware for redirects. Do not require admin here, or login would loop.
  return <>{children}</>;
}
