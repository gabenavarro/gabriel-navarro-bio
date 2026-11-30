import { beforeEach, describe, expect, it } from 'vitest';
import { checkRateLimit, resetRateLimitsForTest } from '#lib/server/rate-limit.js';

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
});
