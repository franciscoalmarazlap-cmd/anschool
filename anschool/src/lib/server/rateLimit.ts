interface Bucket {
  count: number;
  resetAt: number;
}

const store = (globalThis as unknown as { __anschoolRate?: Map<string, Bucket> });
if (!store.__anschoolRate) store.__anschoolRate = new Map();
const buckets = store.__anschoolRate;

export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
    }
    return true;
  }
  bucket.count += 1;
  return bucket.count <= max;
}
