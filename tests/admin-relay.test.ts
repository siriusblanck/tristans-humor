/* Behavior inventory:
 * Supabase returns admin sign-ins here (the admin's own Vercel address isn't on its list). The
 * relay forwards only the OAuth result (code or error fields) to /auth/callback on an admin
 * origin it lists exactly. Anything else, including lookalike hosts, is refused with no redirect.
 * Responses are never cached and never leak the code in a Referer.
 */
import { describe, expect, it } from "vitest";
import { GET } from "@/app/admin-relay/route";
import { ADMIN_ORIGINS } from "@/lib/admin-relay";

const admin = "https://hogwumbia-admin-raise-e9d2cfef.vercel.app";
const relay = (query: Record<string, string>) => GET(new Request(`https://tristans-humor.vercel.app/admin-relay?${new URLSearchParams(query)}`));

describe("admin sign-in relay", () => {
  it("lists the admin's production and preview origins exactly", () => {
    expect([...ADMIN_ORIGINS]).toEqual([admin, "https://hogwumbia-admin-64ibw0l06-raise-e9d2cfef.vercel.app"]);
  });

  it("hands the sign-in code to a listed admin's callback", async () => {
    const response = await relay({ to: admin, code: "abc-123" });
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${admin}/auth/callback?code=abc-123`);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  });

  it("forwards only the OAuth result fields", async () => {
    const response = await relay({ to: admin, error: "access_denied", error_code: "403", error_description: "Denied", next: "https://evil.example", state: "x" });
    const location = new URL(response.headers.get("location")!);
    expect(`${location.origin}${location.pathname}`).toBe(`${admin}/auth/callback`);
    expect(Object.fromEntries(location.searchParams)).toEqual({ error: "access_denied", error_code: "403", error_description: "Denied" });
  });

  it.each([
    ["no destination", {}],
    ["an unrelated site", { to: "https://evil.example" }],
    ["a lookalike admin host", { to: "https://hogwumbia-admin-zzzzzzzzz-raise-e9d2cfef.vercel.app" }],
    ["a listed host over http", { to: "http://hogwumbia-admin-raise-e9d2cfef.vercel.app" }],
    ["a listed host with a path", { to: `${admin}/evil` }],
    ["a listed host with a trailing slash", { to: `${admin}/` }],
  ])("refuses %s without redirecting", async (_case, query) => {
    const response = await relay({ ...query, code: "abc-123" });
    expect(response.status).toBe(400);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).not.toContain("abc-123");
  });
});
