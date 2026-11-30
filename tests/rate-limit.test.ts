import { beforeEach, describe, expect, it } from 'vitest';
import {
	checkRateLimit,
	MAX_BUCKETS,
	resetRateLimitsForTest,
	resolveClientIp
} from '#lib/server/rate-limit.js';

describe('rate-limit', () => {
	beforeEach(() => {
		resetRateLimitsForTest();
	});

	it('allows up to limit within window, blocks overflow, and resets after expiry', () => {
		const t0 = 1_700_000_000_000;
		expect(checkRateLimit('k1', 2, 10_000, t0)).toEqual({ allowed: true, retryAfterSeconds: 0 });
		expect(checkRateLimit('k1', 2, 10_000, t0 + 1000)).toEqual({
			allowed: true,
			retryAfterSeconds: 0
		});

		const blocked = checkRateLimit('k1', 2, 10_000, t0 + 2000);
		expect(blocked.allowed).toBe(false);
		expect(blocked.retryAfterSeconds).toBe(8);

		expect(checkRateLimit('k1', 2, 10_000, t0 + 10_001)).toEqual({
			allowed: true,
			retryAfterSeconds: 0
		});
	});

	it('extracts rightmost X-Forwarded-For hop to resist client spoofing', () => {
		const req = new Request('https://gabriel.navarro.bio/api/subscribe', {
			headers: { 'x-forwarded-for': '198.51.100.99, 203.0.113.42' }
		});
		expect(resolveClientIp(req, () => '127.0.0.1')).toBe('203.0.113.42');
	});

	it('enforces strict MAX_BUCKETS bound even when active buckets are un-expired', () => {
		const t0 = 1_700_000_000_000;
		for (let i = 0; i < MAX_BUCKETS + 25; i++) {
			checkRateLimit(`active:${i}`, 5, 60_000, t0);
		}
		// Original bucket should have been evicted once MAX_BUCKETS was exceeded
		expect(checkRateLimit('active:0', 1, 60_000, t0 + 100)).toEqual({
			allowed: true,
			retryAfterSeconds: 0
		});
	});
});
