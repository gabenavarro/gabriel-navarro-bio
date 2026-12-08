import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import type { AuthProvider, AuthProviders, AuthUser } from '#lib/types/engagement.js';

export const SESSION_COOKIE_NAME = 'gnbio_session';
export const VISITOR_COOKIE_NAME = 'gnbio_vid';
export const OAUTH_STATE_COOKIE_NAME = 'gnbio_oauth_state';

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const OAUTH_STATE_TTL_MS = 1000 * 60 * 10; // 10 minutes
const VISITOR_TTL_SECONDS = 60 * 60 * 24 * 365; // 1 year
const DEV_FALLBACK_SECRET = 'gnbio-local-dev-session-secret-do-not-use-in-prod';

interface SessionPayload {
	user: AuthUser;
	exp: number;
}

interface OAuthStatePayload {
	nonce: string;
	returnTo: string;
	exp: number;
}

export function resolveSessionSecret(overrideSecret?: string): string | null {
	const candidate = overrideSecret ?? process.env.SESSION_SECRET;
	if (candidate && candidate.trim().length >= 16) {
		return candidate.trim();
	}
	if (process.env.NODE_ENV !== 'production') {
		return DEV_FALLBACK_SECRET;
	}
	return null;
}

function signData(encodedPayload: string, secret: string): string {
	return createHmac('sha256', secret).update(encodedPayload).digest('base64url');
}

export function createSignedToken(payload: unknown, overrideSecret?: string): string | null {
	const secret = resolveSessionSecret(overrideSecret);
	if (!secret) return null;
	const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
	return `${encoded}.${signData(encoded, secret)}`;
}

export function verifySignedPayload<T>(token: string | undefined, secret: string | null): T | null {
	if (!token || !secret) return null;
	const dot = token.indexOf('.');
	if (dot <= 0 || dot === token.length - 1) return null;

	const encoded = token.slice(0, dot);
	const providedSig = token.slice(dot + 1);
	const expectedSig = signData(encoded, secret);

	const providedBuf = Buffer.from(providedSig, 'utf8');
	const expectedBuf = Buffer.from(expectedSig, 'utf8');
	if (providedBuf.length !== expectedBuf.length) return null;
	if (!timingSafeEqual(providedBuf, expectedBuf)) return null;

	try {
		return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
	} catch {
		return null;
	}
}

export function createSessionToken(
	user: AuthUser,
	overrideSecret?: string,
	nowMs = Date.now()
): string | null {
	const payload: SessionPayload = { user, exp: nowMs + SESSION_TTL_MS };
	return createSignedToken(payload, overrideSecret);
}

export function verifySessionToken(
	token: string | undefined,
	overrideSecret?: string,
	nowMs = Date.now()
): AuthUser | null {
	const secret = resolveSessionSecret(overrideSecret);
	const payload = verifySignedPayload<SessionPayload>(token, secret);
	if (!payload || typeof payload.exp !== 'number' || payload.exp <= nowMs) {
		return null;
	}
	if (!payload.user?.id || !payload.user?.provider || !payload.user?.name) {
		return null;
	}
	return payload.user;
}

export function createOAuthStateToken(
	returnTo: string,
	overrideSecret?: string,
	nowMs = Date.now()
): { nonce: string; token: string } | null {
	const nonce = randomBytes(16).toString('hex');
	const payload: OAuthStatePayload = {
		nonce,
		returnTo: sanitizeReturnTo(returnTo),
		exp: nowMs + OAUTH_STATE_TTL_MS
	};
	const token = createSignedToken(payload, overrideSecret);
	if (!token) return null;
	return { nonce, token };
}

export function verifyOAuthStateToken(
	token: string | undefined,
	expectedState: string | null,
	overrideSecret?: string,
	nowMs = Date.now()
): { returnTo: string } | null {
	if (!expectedState) return null;
	const secret = resolveSessionSecret(overrideSecret);
	const payload = verifySignedPayload<OAuthStatePayload>(token, secret);
	if (!payload || typeof payload.exp !== 'number' || payload.exp <= nowMs) {
		return null;
	}
	const a = Buffer.from(payload.nonce, 'utf8');
	const b = Buffer.from(expectedState, 'utf8');
	if (a.length !== b.length || !timingSafeEqual(a, b)) {
		return null;
	}
	return { returnTo: sanitizeReturnTo(payload.returnTo) };
}

/**
 * Only permit relative in-site redirect paths after login/logout,
 * blocking protocol-relative (`//evil.com`) or external URLs.
 */
export function sanitizeReturnTo(raw: string | null | undefined, fallback = '/blogs'): string {
	if (!raw) return fallback;
	const trimmed = raw.trim();
	if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
		return fallback;
	}
	return trimmed;
}

/**
 * Append a query parameter to a relative path while keeping any `#hash` fragment at the end.
 */
export function appendQueryParamPreservingHash(
	pathWithOptionalHash: string,
	key: string,
	value: string
): string {
	const hashIdx = pathWithOptionalHash.indexOf('#');
	const base = hashIdx === -1 ? pathWithOptionalHash : pathWithOptionalHash.slice(0, hashIdx);
	const hash = hashIdx === -1 ? '' : pathWithOptionalHash.slice(hashIdx);
	const sep = base.includes('?') ? '&' : '?';
	return `${base}${sep}${encodeURIComponent(key)}=${encodeURIComponent(value)}${hash}`;
}

export function isOwnerAccount(provider: AuthProvider, identifier: string): boolean {
	const norm = identifier.trim().toLowerCase();
	if (!norm) return false;
	if (provider === 'github') {
		const ownerGithub = (process.env.OWNER_GITHUB_LOGIN ?? 'gabenavarro').trim().toLowerCase();
		return Boolean(ownerGithub && norm === ownerGithub);
	}
	const ownerEmail = (process.env.OWNER_EMAIL ?? 'gchinonavarro@gmail.com').trim().toLowerCase();
	return Boolean(ownerEmail && norm === ownerEmail);
}

export function getConfiguredProviders(): AuthProviders {
	const hasSecret = resolveSessionSecret() !== null;
	return {
		github: Boolean(
			hasSecret && process.env.GITHUB_CLIENT_ID?.trim() && process.env.GITHUB_CLIENT_SECRET?.trim()
		),
		google: Boolean(
			hasSecret && process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
		)
	};
}

export function setSessionCookie(cookies: Cookies, user: AuthUser, secure: boolean): boolean {
	const token = createSessionToken(user);
	if (!token) return false;
	cookies.set(SESSION_COOKIE_NAME, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure,
		maxAge: Math.floor(SESSION_TTL_MS / 1000)
	});
	return true;
}

export function clearSessionCookie(cookies: Cookies, secure: boolean): void {
	cookies.delete(SESSION_COOKIE_NAME, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure
	});
}

export function setOAuthStateCookie(cookies: Cookies, token: string, secure: boolean): void {
	cookies.set(OAUTH_STATE_COOKIE_NAME, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure,
		maxAge: Math.floor(OAUTH_STATE_TTL_MS / 1000)
	});
}

export function consumeOAuthStateCookie(
	cookies: Cookies,
	expectedState: string | null,
	secure: boolean
): { returnTo: string } | null {
	const raw = cookies.get(OAUTH_STATE_COOKIE_NAME);
	cookies.delete(OAUTH_STATE_COOKIE_NAME, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure
	});
	return verifyOAuthStateToken(raw, expectedState);
}

/**
 * Return the visitor ID cookie for anonymous like persistence, creating one if requested.
 */
export function getOrCreateVisitorId(
	cookies: Cookies,
	secure: boolean,
	createIfMissing: boolean
): string | null {
	const existing = cookies.get(VISITOR_COOKIE_NAME);
	if (existing && /^[a-f0-9]{32}$/.test(existing)) {
		return existing;
	}
	if (!createIfMissing) return null;
	const created = randomBytes(16).toString('hex');
	cookies.set(VISITOR_COOKIE_NAME, created, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure,
		maxAge: VISITOR_TTL_SECONDS
	});
	return created;
}
