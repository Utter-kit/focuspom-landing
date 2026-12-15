import { createHash } from "node:crypto";
import { getDeployStore } from "@netlify/blobs";

// Preview traffic stays within its own deploy. A heartbeat is an independent,
// disposable cache key, so simultaneous visitors never overwrite a shared total.
export const config = {
  rateLimit: { action: "rate_limit", aggregateBy: "ip", windowSize: 60, windowLimit: 60 },
};

export async function activeBrowsers(store, token, now) {
  if (token) {
    const hash = createHash("sha256").update(token).digest("hex").slice(0, 32);
    await store.set(now + "/" + hash, "1");
  }
  const { blobs } = await store.list();
  const active = new Set();
  const stale = [];
  for (const { key } of blobs) {
    const [stamp, hash] = key.split("/");
    if (Number(stamp) > now - 60_000 && hash) active.add(hash);
    else if (stale.length < 12) stale.push(key);
  }
  // The timestamp is part of the key. A late cleanup can't remove a newer ping.
  await Promise.allSettled(stale.map(key => store.delete(key)));
  return active.size;
}

export default async function handler(request) {
  const post = request.method === "POST";
  if (!post && request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET, POST" } });
  const token = request.headers.get("X-Focus-Token");
  if (post && (request.headers.get("Origin") !== new URL(request.url).origin ||
      !/^[a-f0-9]{32}$/.test(token ?? ""))) {
    return new Response(null, { status: 400 });
  }
  try {
    const store = getDeployStore({ name: "focus-presence", consistency: "strong" });
    const count = await activeBrowsers(store, post ? token : null, Date.now());
    return Response.json({ count }, { headers: {
      "Cache-Control": "no-store",
      "Netlify-CDN-Cache-Control": post ? "no-store" : "public, s-maxage=10",
    } });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
