import { describe, expect, it } from 'vitest';
import {
	appendQueryParamPreservingHash,
	createOAuthStateToken,
	createSessionToken,
	isOwnerAccount,
	sanitizeReturnTo,
	verifyOAuthStateToken,
	verifySessionToken
} from '#lib/server/auth.js';
import type { AuthUser } from '#lib/types/engagement.js';

const SECRET = 'unit-test-session-secret-0123456789';

const SAMPLE_USER: AuthUser = {
	id: 'github:42',
	provider: 'github',
	name: 'Gabriel Navarro',
	handle: '@gabenavarro',
	avatarUrl: 'https://avatars.githubusercontent.com/u/42',
	isOwner: true
};

describe('auth & session tokens', () => {
	it('signs and verifies session tokens and rejects tampering or expiry', () => {
		const now = 1_700_000_000_000;
		const token = createSessionToken(SAMPLE_USER, SECRET, now);
		expect(token).not.toBeNull();

		const verified = verifySessionToken(token ?? undefined, SECRET, now + 10_000);
		expect(verified).toEqual(SAMPLE_USER);

		// Tampered signature rejected
		const tampered = `${token?.slice(0, -4)}xxxx`;
		expect(verifySessionToken(tampered, SECRET, now + 10_000)).toBeNull();

		// Wrong secret rejected
		expect(
			verifySessionToken(token ?? undefined, 'different-secret-0123456789', now + 10_000)
		).toBeNull();

		// Expired token rejected (14+ days later)
		expect(
			verifySessionToken(token ?? undefined, SECRET, now + 1000 * 60 * 60 * 24 * 15)
		).toBeNull();
	});

	it('signs and verifies OAuth state nonces and blocks mismatched state', () => {
		const now = 1_700_000_000_000;
		const state = createOAuthStateToken('/blogs/slug/test-post#comments', SECRET, now);
		expect(state).not.toBeNull();

		const ok = verifyOAuthStateToken(state?.token, state?.nonce ?? null, SECRET, now + 60_000);
		expect(ok).toEqual({ returnTo: '/blogs/slug/test-post#comments' });

		// Wrong nonce or expired
		expect(verifyOAuthStateToken(state?.token, 'wrong-nonce', SECRET, now + 60_000)).toBeNull();
		expect(
			verifyOAuthStateToken(state?.token, state?.nonce ?? null, SECRET, now + 11 * 60_000)
		).toBeNull();
	});

	it('sanitizes returnTo paths and rejects open redirects', () => {
		expect(sanitizeReturnTo('/blogs/slug/foo#comments')).toBe('/blogs/slug/foo#comments');
		expect(sanitizeReturnTo('//evil.com')).toBe('/blogs');
		expect(sanitizeReturnTo('https://evil.com')).toBe('/blogs');
		expect(sanitizeReturnTo('/\\evil.com')).toBe('/blogs');
		expect(sanitizeReturnTo(undefined)).toBe('/blogs');
	});

	it('matches owner accounts case-insensitively for GitHub and Google', () => {
		expect(isOwnerAccount('github', 'GabeNavarro')).toBe(true);
		expect(isOwnerAccount('github', 'someoneelse')).toBe(false);
		expect(isOwnerAccount('google', 'GChinoNavarro@gmail.com')).toBe(true);
		expect(isOwnerAccount('google', 'reader@example.com')).toBe(false);
	});

	it('appends query params before hash fragments cleanly', () => {
		expect(appendQueryParamPreservingHash('/blogs/slug/test#comments', 'auth_error', 'token')).toBe(
			'/blogs/slug/test?auth_error=token#comments'
		);
		expect(appendQueryParamPreservingHash('/blogs?tag=ml#comments', 'auth_error', 'state')).toBe(
			'/blogs?tag=ml&auth_error=state#comments'
		);
		expect(appendQueryParamPreservingHash('/blogs', 'auth_error', 'secret')).toBe(
			'/blogs?auth_error=secret'
		);
	});
});
