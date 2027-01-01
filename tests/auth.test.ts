import { afterEach, describe, expect, it, vi } from 'vitest';
import { isRedirect } from '@sveltejs/kit';
import { GET as githubAuthGet } from '../src/routes/auth/github/+server.js';
import { GET as googleAuthGet } from '../src/routes/auth/google/+server.js';
import { handle } from '../src/hooks.server.js';
import {
	appendQueryParamPreservingHash,
	createCodeChallengeS256,
	createOAuthStateToken,
	createSessionToken,
	HOST_SESSION_COOKIE_NAME,
	isFreshVaultSession,
	isOwnerAccount,
	readVerifiedSessionFromCookies,
	sanitizeReturnTo,
	SESSION_COOKIE_NAME,
	verifyOAuthStateToken,
	verifySession,
	verifySessionToken
} from '#lib/server/auth.js';
import type { AuthUser } from '#lib/types/engagement.js';

const SECRET = 'unit-test-session-secret-0123456789';

const SAMPLE_GITHUB_USER: AuthUser = {
	id: 'github:42',
	provider: 'github',
	name: 'Gabriel Navarro',
	handle: '@gabenavarro',
	avatarUrl: 'https://avatars.githubusercontent.com/u/42',
	isOwner: true
};

const SAMPLE_GOOGLE_USER: AuthUser = {
	id: 'google:1234567890',
	provider: 'google',
	name: 'Gabriel Navarro',
	handle: '',
	avatarUrl: 'https://lh3.googleusercontent.com/a/example',
	isOwner: true
};

function createMockCookies(initial: Record<string, string> = {}) {
	const jar = new Map<string, string>(Object.entries(initial));
	return {
		get: vi.fn((name: string) => jar.get(name)),
		getAll: vi.fn(() => Array.from(jar.entries()).map(([name, value]) => ({ name, value }))),
		set: vi.fn((name: string, value: string) => {
			jar.set(name, value);
		}),
		delete: vi.fn((name: string) => {
			jar.delete(name);
		}),
		serialize: vi.fn(() => ''),
		parse: vi.fn((cookie: string) => {
			const idx = cookie.indexOf('=');
			const name = idx > 0 ? cookie.slice(0, idx).trim() : cookie.trim();
			const value =
				idx > 0
					? (cookie
							.slice(idx + 1)
							.split(';')[0]
							?.trim() ?? '')
					: '';
			return { name, value };
		})
	};
}

describe('auth & session tokens', () => {
	const origEnv = {
		NODE_ENV: process.env.NODE_ENV,
		OWNER_EMAIL: process.env.OWNER_EMAIL,
		OWNER_GOOGLE_SUB: process.env.OWNER_GOOGLE_SUB,
		SESSION_EPOCH: process.env.SESSION_EPOCH,
		APP_MODE: process.env.APP_MODE,
		APP_ENV: process.env.APP_ENV,
		SITE_REQUIRE_OWNER_AUTH: process.env.SITE_REQUIRE_OWNER_AUTH,
		SESSION_SECRET: process.env.SESSION_SECRET
	};

	afterEach(() => {
		for (const [k, v] of Object.entries(origEnv)) {
			if (v === undefined) delete process.env[k];
			else process.env[k] = v;
		}
	});

	it('signs and verifies session tokens and rejects tampering or expiry', () => {
		const now = 1_700_000_000_000;
		const token = createSessionToken(SAMPLE_GITHUB_USER, SECRET, now);
		expect(token).not.toBeNull();

		const verified = verifySessionToken(token ?? undefined, SECRET, now + 10_000);
		expect(verified).toEqual(SAMPLE_GITHUB_USER);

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

	it('restricts isVaultOwner strictly to verified Google owner email, pinned sub, and session epoch', () => {
		const now = 1_700_000_000_000;
		process.env.OWNER_EMAIL = 'gchinonavarro@gmail.com';
		delete process.env.OWNER_GOOGLE_SUB;
		process.env.SESSION_EPOCH = '1';

		// GitHub owner NEVER gets vault owner access
		const ghToken = createSessionToken(SAMPLE_GITHUB_USER, SECRET, now, {
			email: 'gchinonavarro@gmail.com',
			emailVerified: true,
			sub: '42'
		});
		const ghVerified = verifySession(ghToken ?? undefined, SECRET, now + 1_000);
		expect(ghVerified?.user.isOwner).toBe(true);
		expect(ghVerified?.isVaultOwner).toBe(false);

		// Unverified Google email rejected
		const unverifiedToken = createSessionToken(SAMPLE_GOOGLE_USER, SECRET, now, {
			email: 'gchinonavarro@gmail.com',
			emailVerified: false,
			sub: 'google-sub-1'
		});
		expect(verifySession(unverifiedToken ?? undefined, SECRET, now + 1_000)?.isVaultOwner).toBe(
			false
		);

		// Verified Google owner granted vault owner and expires after 7 days
		const gToken = createSessionToken(SAMPLE_GOOGLE_USER, SECRET, now, {
			email: 'GChinoNavarro@gmail.com',
			emailVerified: true,
			sub: 'google-sub-1'
		});
		const gVerified = verifySession(gToken ?? undefined, SECRET, now + 1_000);
		expect(gVerified?.isVaultOwner).toBe(true);
		expect(gVerified?.user.isVaultOwner).toBe(true);
		expect(verifySession(gToken ?? undefined, SECRET, now + 1000 * 60 * 60 * 24 * 8)).toBeNull();

		// Pinned OWNER_GOOGLE_SUB blocks mismatching sub
		process.env.OWNER_GOOGLE_SUB = 'different-sub';
		expect(verifySession(gToken ?? undefined, SECRET, now + 1_000)?.isVaultOwner).toBe(false);
		process.env.OWNER_GOOGLE_SUB = 'google-sub-1';
		expect(verifySession(gToken ?? undefined, SECRET, now + 1_000)?.isVaultOwner).toBe(true);

		// Bumping SESSION_EPOCH revokes older tokens immediately
		process.env.SESSION_EPOCH = '2';
		expect(verifySession(gToken ?? undefined, SECRET, now + 1_000)).toBeNull();

		// Freshness check for high-impact promote actions
		expect(isFreshVaultSession(now, 15 * 60_000, now + 10 * 60_000)).toBe(true);
		expect(isFreshVaultSession(now, 15 * 60_000, now + 16 * 60_000)).toBe(false);
		expect(isFreshVaultSession(null, 15 * 60_000, now)).toBe(false);
	});

	it('never grants vault access from legacy non-__Host- cookie in production', () => {
		process.env.NODE_ENV = 'production';
		process.env.SESSION_SECRET = SECRET;
		const now = Date.now();
		const gToken = createSessionToken(SAMPLE_GOOGLE_USER, SECRET, now, {
			email: 'gchinonavarro@gmail.com',
			emailVerified: true,
			sub: 'google-sub-1'
		});
		expect(gToken).not.toBeNull();

		const legacyCookies = createMockCookies({ [SESSION_COOKIE_NAME]: gToken ?? '' });
		const legacySession = readVerifiedSessionFromCookies(legacyCookies, SECRET, now + 1_000);
		expect(legacySession?.isVaultOwner).toBe(false);

		const hostCookies = createMockCookies({ [HOST_SESSION_COOKIE_NAME]: gToken ?? '' });
		const hostSession = readVerifiedSessionFromCookies(hostCookies, SECRET, now + 1_000);
		expect(hostSession?.isVaultOwner).toBe(true);
	});

	it('signs and verifies OAuth state nonces with optional PKCE verifier and blocks mismatch', () => {
		const now = 1_700_000_000_000;
		const state = createOAuthStateToken('/blogs/slug/test-post#comments', SECRET, now, {
			pkce: true
		});
		expect(state).not.toBeNull();
		expect(state?.codeVerifier).toBeTruthy();
		expect(state?.codeChallenge).toBe(createCodeChallengeS256(state?.codeVerifier ?? ''));

		const ok = verifyOAuthStateToken(state?.token, state?.nonce ?? null, SECRET, now + 60_000);
		expect(ok).toEqual({
			returnTo: '/blogs/slug/test-post#comments',
			codeVerifier: state?.codeVerifier
		});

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

	it('fails closed and sets X-Robots-Tag when APP_MODE=studio or SITE_REQUIRE_OWNER_AUTH=true', async () => {
		process.env.SESSION_SECRET = SECRET;
		process.env.APP_MODE = 'studio';
		process.env.APP_ENV = 'production';
		const resolve = vi.fn(() => Promise.resolve(new Response('ok')));

		const pageRes = await handle({
			event: {
				request: new Request('https://studio.navarro.bio/'),
				url: new URL('https://studio.navarro.bio/'),
				cookies: createMockCookies(),
				locals: { user: null, isVaultOwner: false, sessionIat: null }
			},
			resolve
		} as unknown as Parameters<typeof handle>[0]);
		expect(pageRes.status).toBe(302);
		expect(pageRes.headers.get('location')).toBe('/auth/google?returnTo=%2F');
		expect(pageRes.headers.get('x-robots-tag')).toBe('noindex, nofollow, noarchive');
		expect(resolve).not.toHaveBeenCalled();

		const apiRes = await handle({
			event: {
				request: new Request('https://studio.navarro.bio/api/admin/health'),
				url: new URL('https://studio.navarro.bio/api/admin/health'),
				cookies: createMockCookies(),
				locals: { user: null, isVaultOwner: false, sessionIat: null }
			},
			resolve
		} as unknown as Parameters<typeof handle>[0]);
		expect(apiRes.status).toBe(401);
		expect(apiRes.headers.get('x-robots-tag')).toBe('noindex, nofollow, noarchive');

		// Staging /robots.txt passes through with X-Robots-Tag
		process.env.APP_MODE = 'web';
		process.env.APP_ENV = 'staging';
		process.env.SITE_REQUIRE_OWNER_AUTH = 'true';
		const robotsRes = await handle({
			event: {
				request: new Request('https://gabriel-staging.navarro.bio/robots.txt'),
				url: new URL('https://gabriel-staging.navarro.bio/robots.txt'),
				cookies: createMockCookies(),
				locals: { user: null, isVaultOwner: false, sessionIat: null }
			},
			resolve
		} as unknown as Parameters<typeof handle>[0]);
		expect(robotsRes.status).toBe(200);
		expect(robotsRes.headers.get('x-robots-tag')).toBe('noindex, nofollow, noarchive');
	});
});

describe('OAuth initiation external redirects', () => {
	const origEnv = {
		SESSION_SECRET: process.env.SESSION_SECRET,
		GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID,
		GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET,
		GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
		GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET
	};

	afterEach(() => {
		for (const [k, v] of Object.entries(origEnv)) {
			if (v === undefined) delete process.env[k];
			else process.env[k] = v;
		}
	});

	it('redirects /auth/github to GitHub OAuth authorize without external redirect error', async () => {
		process.env.SESSION_SECRET = SECRET;
		process.env.GITHUB_CLIENT_ID = 'gh-client-id-123';
		process.env.GITHUB_CLIENT_SECRET = 'gh-client-secret-123';

		const cookies = createMockCookies();
		const setHeaders = vi.fn();
		let caught: unknown;
		try {
			await githubAuthGet({
				url: new URL('https://gabriel.navarro.bio/auth/github?returnTo=%2Fblogs%2Fslug%2Ftest'),
				cookies,
				setHeaders
			} as unknown as Parameters<typeof githubAuthGet>[0]);
		} catch (err) {
			caught = err;
		}

		expect(isRedirect(caught)).toBe(true);
		if (isRedirect(caught)) {
			expect(caught.status).toBe(302);
			expect(caught.location).toMatch(/^https:\/\/github\.com\/login\/oauth\/authorize\?/);
			const parsed = new URL(caught.location);
			expect(parsed.searchParams.get('client_id')).toBe('gh-client-id-123');
			expect(parsed.searchParams.get('redirect_uri')).toBe(
				'https://gabriel.navarro.bio/auth/github/callback'
			);
		}
		expect(setHeaders).toHaveBeenCalledWith({ 'Cache-Control': 'no-store' });
		expect(cookies.set).toHaveBeenCalledOnce();
	});

	it('redirects /auth/google with PKCE S256 challenge and no-store header', async () => {
		process.env.SESSION_SECRET = SECRET;
		process.env.GOOGLE_CLIENT_ID = 'google-client-id-123';
		process.env.GOOGLE_CLIENT_SECRET = 'google-client-secret-123';

		const cookies = createMockCookies();
		const setHeaders = vi.fn();
		let caught: unknown;
		try {
			await googleAuthGet({
				url: new URL('https://gabriel.navarro.bio/auth/google?returnTo=%2Fblogs%2Fslug%2Ftest'),
				cookies,
				setHeaders
			} as unknown as Parameters<typeof googleAuthGet>[0]);
		} catch (err) {
			caught = err;
		}

		expect(isRedirect(caught)).toBe(true);
		if (isRedirect(caught)) {
			expect(caught.status).toBe(302);
			expect(caught.location).toMatch(/^https:\/\/accounts\.google\.com\/o\/oauth2\/v2\/auth\?/);
			const parsed = new URL(caught.location);
			expect(parsed.searchParams.get('client_id')).toBe('google-client-id-123');
			expect(parsed.searchParams.get('code_challenge_method')).toBe('S256');
			expect(parsed.searchParams.get('code_challenge')).toBeTruthy();
			expect(parsed.searchParams.get('redirect_uri')).toBe(
				'https://gabriel.navarro.bio/auth/google/callback'
			);
		}
		expect(setHeaders).toHaveBeenCalledWith({ 'Cache-Control': 'no-store' });
		expect(cookies.set).toHaveBeenCalledOnce();
	});
});
