/**
 * Turn a database / network error into a plain message for the UI.
 * Never shows raw database text (constraint names, policy names, SQL codes).
 */
export function friendlyError(err: unknown, fallback = "Something went wrong. Please try again."): string {
  const e = (err ?? {}) as { code?: string; message?: string; status?: number };
  const msg = (e.message ?? "").toLowerCase();
  if (e.code === "23505" || msg.includes("duplicate key")) return "That already exists. Please use a different name or value.";
  if (e.code === "23503" || msg.includes("foreign key")) return "This is still used elsewhere, so it can't be changed or removed.";
  if (e.code === "23514" || msg.includes("check constraint")) return "Some details aren't valid. Please check the form and try again.";
  if (e.code === "23502" || msg.includes("null value")) return "Please fill in all required fields.";
  if (e.code === "42501" || msg.includes("row-level security") || msg.includes("permission denied")) return "You don't have permission to do that.";
  if (e.code === "PGRST116") return "That item no longer exists. Refresh the page.";
  if (msg.includes("failed to fetch") || msg.includes("network")) return "Can't reach the server. Check your connection and try again.";
  if (msg.includes("jwt") || msg.includes("session")) return "Your session has expired. Please sign in again.";
  // Messages written by our own database rules are already plain English (e.g. "Only admins can suspend").
  if (e.message && /^[A-Z][^_{}<>]*$/.test(e.message) && !/violates|relation|column|syntax|function/i.test(e.message)) return e.message;
  return fallback;
}
