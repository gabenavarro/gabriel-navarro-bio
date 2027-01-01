import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import type { AuthProvider, AuthProviders, AuthUser } from '#lib/types/engagement.js';

export const SESSION_COOKIE_NAME = 'gnbio_session';
export const HOST_SESSION_COOKIE_NAME = '__Host-gnbio_session';
export const VISITOR_COOKIE_NAME = 'gnbio_vid';
export const OAUTH_STATE_COOKIE_NAME = 'gnbio_oauth_state';

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days (public readers)
const VAULT_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days max (Google vault owner)
const OAUTH_STATE_TTL_MS = 1000 * 60 * 10; // 10 minutes
const VISITOR_TTL_SECONDS = 60 * 60 * 24 * 365; // 1 year
const DEV_FALLBACK_SECRET = 'gnbio-local-dev-session-secret-do-not-use-in-prod';

export const DEFAULT_FRESH_VAULT_MAX_AGE_MS = 15 * 60_000;

export interface SessionMeta {
	sub?: string;
	email?: string;
	emailVerified?: boolean;
}

export interface SessionPayload {
	user: AuthUser;
	sub?: string;
	email?: string;
	emailVerified?: boolean;
	iat?: number;
	ver?: number;
	exp: number;
}

export interface VerifiedSession {
	user: AuthUser;
	isVaultOwner: boolean;
	sessionIat: number;
	ver: number;
	sub?: string;
	email?: string;
	emailVerified: boolean;
}

interface OAuthStatePayload {
	nonce: string;
	returnTo: string;
	codeVerifier?: string;
	exp: number;
}

export function getSessionCookieName(secure: boolean): string {
	return secure ? HOST_SESSION_COOKIE_NAME : SESSION_COOKIE_NAME;
}

export function getCurrentSessionEpoch(): number {
	const parsed = Number.parseInt((process.env.SESSION_EPOCH ?? '1').trim(), 10);
	return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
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

export function evaluateVaultOwner(
	user: Pick<AuthUser, 'provider'>,
	meta: { sub?: string; email?: string; emailVerified?: boolean; ver?: number }
): boolean {
	if (user.provider !== 'google') return false;
	if (meta.emailVerified !== true) return false;

	const expectedEmail = (process.env.OWNER_EMAIL ?? 'gchinonavarro@gmail.com').trim().toLowerCase();
	const actualEmail = (meta.email ?? '').trim().toLowerCase();
	if (!expectedEmail || !actualEmail || actualEmail !== expectedEmail) return false;

	const pinnedSub = (process.env.OWNER_GOOGLE_SUB ?? '').trim();
	if (pinnedSub && meta.sub !== pinnedSub) return false;

	const tokenVer = typeof meta.ver === 'number' && Number.isFinite(meta.ver) ? meta.ver : 0;
	return tokenVer >= getCurrentSessionEpoch();
}

export function isFreshVaultSession(
	sessionIat: number | null | undefined,
	maxAgeMs = DEFAULT_FRESH_VAULT_MAX_AGE_MS,
	nowMs = Date.now()
): boolean {
	if (typeof sessionIat !== 'number' || !Number.isFinite(sessionIat)) return false;
	const age = nowMs - sessionIat;
	return age >= 0 && age <= maxAgeMs;
}

export function createSessionToken(
	user: AuthUser,
	overrideSecret?: string,
	nowMs = Date.now(),
	meta: SessionMeta = {}
): string | null {
	const ver = getCurrentSessionEpoch();
	const cleanUser: AuthUser = {
		id: user.id,
		provider: user.provider,
		name: user.name,
		handle: user.handle,
		avatarUrl: user.avatarUrl,
		isOwner: user.isOwner
	};
	const ttl = cleanUser.provider === 'google' ? VAULT_SESSION_TTL_MS : SESSION_TTL_MS;
	const payload: SessionPayload = {
		user: cleanUser,
		sub: meta.sub,
		email: meta.email ? meta.email.trim().toLowerCase() : undefined,
		emailVerified: meta.emailVerified === true ? true : undefined,
		iat: nowMs,
		ver,
		exp: nowMs + ttl
	};
	return createSignedToken(payload, overrideSecret);
}

export function verifySession(
	token: string | undefined,
	overrideSecret?: string,
	nowMs = Date.now(),
	allowVault = true
): VerifiedSession | null {
	const secret = resolveSessionSecret(overrideSecret);
	const payload = verifySignedPayload<SessionPayload>(token, secret);
	if (!payload || typeof payload.exp !== 'number' || payload.exp <= nowMs) {
		return null;
	}
	if (!payload.user?.id || !payload.user?.provider || !payload.user?.name) {
		return null;
	}

	const ver = typeof payload.ver === 'number' && Number.isFinite(payload.ver) ? payload.ver : 1;
	const sessionIat =
		typeof payload.iat === 'number' && Number.isFinite(payload.iat) ? payload.iat : 0;

	// Enforce revocation epoch across all sessions.
	if (ver < getCurrentSessionEpoch()) {
		return null;
	}

	const isVaultOwner =
		allowVault &&
		evaluateVaultOwner(payload.user, {
			sub: payload.sub,
			email: payload.email,
			emailVerified: payload.emailVerified,
			ver
		});

	const user: AuthUser = {
		id: payload.user.id,
		provider: payload.user.provider,
		name: payload.user.name,
		handle: payload.user.handle,
		avatarUrl: payload.user.avatarUrl,
		isOwner: Boolean(payload.user.isOwner),
		...(isVaultOwner ? { isVaultOwner: true } : {})
	};

	return {
		user,
		isVaultOwner,
		sessionIat,
		ver,
		sub: payload.sub,
		email: payload.email,
		emailVerified: payload.emailVerified === true
	};
}

export function verifySessionToken(
	token: string | undefined,
	overrideSecret?: string,
	nowMs = Date.now()
): AuthUser | null {
	return verifySession(token, overrideSecret, nowMs)?.user ?? null;
}

export function readVerifiedSessionFromCookies(
	cookies: Cookies,
	overrideSecret?: string,
	nowMs = Date.now()
): VerifiedSession | null {
	const hostToken = cookies.get(HOST_SESSION_COOKIE_NAME);
	if (hostToken) {
		return verifySession(hostToken, overrideSecret, nowMs, true);
	}
	const legacyToken = cookies.get(SESSION_COOKIE_NAME);
	if (!legacyToken) return null;
	// Legacy non-__Host- cookie works for non-HTTPS local dev, or non-vault public reader migration in prod.
	const allowVault = process.env.NODE_ENV !== 'production';
	return verifySession(legacyToken, overrideSecret, nowMs, allowVault);
}

export function createCodeChallengeS256(codeVerifier: string): string {
	return createHash('sha256').update(codeVerifier).digest('base64url');
}

export function createOAuthStateToken(
	returnTo: string,
	overrideSecret?: string,
	nowMs = Date.now(),
	options: { pkce?: boolean } = {}
): { nonce: string; token: string; codeVerifier?: string; codeChallenge?: string } | null {
	const nonce = randomBytes(16).toString('hex');
	const codeVerifier = options.pkce ? randomBytes(32).toString('base64url') : undefined;
	const payload: OAuthStatePayload = {
		nonce,
		returnTo: sanitizeReturnTo(returnTo),
		...(codeVerifier ? { codeVerifier } : {}),
		exp: nowMs + OAUTH_STATE_TTL_MS
	};
	const token = createSignedToken(payload, overrideSecret);
	if (!token) return null;
	return {
		nonce,
		token,
		...(codeVerifier ? { codeVerifier, codeChallenge: createCodeChallengeS256(codeVerifier) } : {})
	};
}

export function verifyOAuthStateToken(
	token: string | undefined,
	expectedState: string | null,
	overrideSecret?: string,
	nowMs = Date.now()
): { returnTo: string; codeVerifier?: string } | null {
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
	return {
		returnTo: sanitizeReturnTo(payload.returnTo),
		...(payload.codeVerifier ? { codeVerifier: payload.codeVerifier } : {})
	};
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

export function setSessionCookie(
	cookies: Cookies,
	user: AuthUser,
	secure: boolean,
	meta: SessionMeta = {}
): boolean {
	const token = createSessionToken(user, undefined, Date.now(), meta);
	if (!token) return false;
	const ttlSeconds = Math.floor(
		(user.provider === 'google' ? VAULT_SESSION_TTL_MS : SESSION_TTL_MS) / 1000
	);
	const cookieName = getSessionCookieName(secure);
	cookies.set(cookieName, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure,
		maxAge: ttlSeconds
	});
	// Remove legacy cookie when issuing __Host- cookie so stale tokens never linger.
	if (secure) {
		cookies.delete(SESSION_COOKIE_NAME, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: true
		});
	}
	return true;
}

export function clearSessionCookie(cookies: Cookies, secure: boolean): void {
	if (secure) {
		cookies.delete(HOST_SESSION_COOKIE_NAME, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: true
		});
	}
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
): { returnTo: string; codeVerifier?: string } | null {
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
