interface Bucket {
	count: number;
	resetAt: number;
}

const buckets = new Map<string, Bucket>();
export const MAX_BUCKETS = 5000;

function pruneExpired(now: number): void {
	if (buckets.size < MAX_BUCKETS) return;
	for (const [k, v] of buckets.entries()) {
		if (v.resetAt <= now) buckets.delete(k);
	}
}

export interface RateLimitResult {
	allowed: boolean;
	retryAfterSeconds: number;
}

export function checkRateLimit(
	key: string,
	limit: number,
	windowMs: number,
	nowMs = Date.now()
): RateLimitResult {
	pruneExpired(nowMs);
	if (!buckets.has(key) && buckets.size >= MAX_BUCKETS) {
		const oldest = buckets.keys().next().value;
		if (oldest !== undefined) buckets.delete(oldest);
	}

	const current = buckets.get(key);
	if (!current || current.resetAt <= nowMs) {
		buckets.delete(key);
		buckets.set(key, { count: 1, resetAt: nowMs + windowMs });
		return { allowed: true, retryAfterSeconds: 0 };
	}

	if (current.count >= limit) {
		return {
			allowed: false,
			retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - nowMs) / 1000))
		};
	}

	current.count += 1;
	return { allowed: true, retryAfterSeconds: 0 };
}

export function resolveClientIp(request: Request, getClientAddress: () => string): string {
	const header = request.headers.get('x-forwarded-for');
	if (header) {
		const hops = header
			.split(',')
			.map((part) => part.trim())
			.filter(Boolean);
		if (hops.length > 0) {
			return hops[hops.length - 1];
		}
	}
	try {
		return getClientAddress();
	} catch {
		return 'unknown';
	}
}

export function resetRateLimitsForTest(): void {
	buckets.clear();
}
