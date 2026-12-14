import { relayTarget } from "@/lib/admin-relay";

// Never cache a sign-in hand-off, and never send its code on in a Referer.
const PRIVATE_HEADERS = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

export async function GET(request: Request) {
  const target = relayTarget(new URL(request.url).searchParams);
  if (!target) {
    return new Response("This address can't receive admin sign-ins.", { status: 400, headers: { ...PRIVATE_HEADERS, "Content-Type": "text/plain; charset=utf-8" } });
  }
  return new Response(null, { status: 303, headers: { ...PRIVATE_HEADERS, Location: target } });
}
