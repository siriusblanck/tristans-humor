/**
 * The admin app's Google sign-in returns here because Supabase only accepts this domain (and
 * localhost:3000) as a return address, and that list can't be edited while the account is locked.
 * Origins are listed exactly, never as a pattern: anyone can create a Vercel project whose
 * address matches a pattern, and a relayed code must only reach the admin that started sign-in.
 */
export const ADMIN_ORIGINS: ReadonlySet<string> = new Set([
  "https://hogwumbia-admin-raise-e9d2cfef.vercel.app",
  "https://hogwumbia-admin-64ibw0l06-raise-e9d2cfef.vercel.app",
]);

/** Only the OAuth result travels on; anything else in the query is dropped. */
const FORWARDED_FIELDS = ["code", "error", "error_code", "error_description"] as const;

/** The admin callback to hand this sign-in to, or null when `to` isn't a listed admin origin. */
export function relayTarget(params: URLSearchParams): string | null {
  const to = params.get("to");
  if (!to || !ADMIN_ORIGINS.has(to)) return null;
  const forward = new URLSearchParams();
  for (const field of FORWARDED_FIELDS) {
    const value = params.get(field);
    if (value !== null) forward.set(field, value);
  }
  return `${to}/auth/callback?${forward}`;
}
