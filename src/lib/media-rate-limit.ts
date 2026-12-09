import "server-only";

const buckets = new Map<string, number[]>();

export function checkMediaRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs = 60_000,
): { limited: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const cutoff = now - windowMs;

  if (buckets.size > 1000) {
    for (const [k, stamps] of buckets.entries()) {
      const active = stamps.filter((t) => t > cutoff);
      if (active.length === 0) {
        buckets.delete(k);
      } else {
        buckets.set(k, active);
      }
    }
  }

  const timestamps = (buckets.get(bucketKey) ?? []).filter((t) => t > cutoff);
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(bucketKey, timestamps);
    return { limited: true, retryAfterSeconds };
  }

  timestamps.push(now);
  buckets.set(bucketKey, timestamps);
  return { limited: false, retryAfterSeconds: 0 };
}
