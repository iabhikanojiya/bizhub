/**
 * Public site chrome. `SiteHeader` is a server component that looks up the
 * signed-in user so the header shows their menu instead of "Log in".
 * Client components (e.g. admin auth pages) use `SiteHeaderView` directly.
 */
import { getViewer } from "@/lib/viewer";
import { SiteHeaderView } from "./site-header";

export { SiteFooter } from "./site-footer";
export { SiteHeaderView } from "./site-header";

export async function SiteHeader() {
  const viewer = await getViewer();
  return <SiteHeaderView viewer={viewer} />;
}
