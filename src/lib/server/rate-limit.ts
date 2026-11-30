interface Bucket {
	count: number;
	resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5000;

function pruneExpired(now: number): void {
	if (buckets.size <= MAX_BUCKETS) return;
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
	const current = buckets.get(key);
	if (!current || current.resetAt <= nowMs) {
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
	const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
	if (forwarded) return forwarded;
	try {
		return getClientAddress();
	} catch {
		return 'unknown';
	}
}

export function resetRateLimitsForTest(): void {
	buckets.clear();
}
