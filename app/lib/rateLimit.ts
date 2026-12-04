// A small in-memory rate limit. It is per server instance, so on Vercel it slows a burst
// from one address rather than guaranteeing a hard cap. For a hard cap add a Vercel Firewall
// rate-limit rule on /api/quiz/signup.
const hits = new Map<string, number[]>();

// true when this call is allowed: fewer than `limit` calls for `key` in the last `windowMs`.
export function allow(key: string, limit: number, windowMs: number, now: number = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((at) => at > now - windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, times] of hits) if (!times.some((at) => at > now - 86_400_000)) hits.delete(k);
  }
  return true;
}

export function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
}
