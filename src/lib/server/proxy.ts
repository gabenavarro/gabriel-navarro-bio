import { json } from '@sveltejs/kit';

interface CachedToken {
	token: string;
	expiresAt: number;
}

interface CachedResponse {
	status: number;
	statusText: string;
	contentType: string | null;
	body: string;
	expiresAt: number;
}

interface UpstreamPayload {
	status: number;
	statusText: string;
	contentType: string | null;
	contentDisposition: string | null;
	body: string;
	ok: boolean;
}

export interface ProxyRequestOptions {
	serviceName: string;
	serviceUrl: string;
	access: 'public' | 'private';
	isAuthenticatedOwner: boolean;
	method: 'GET' | 'POST' | 'PUT' | 'DELETE';
	path: string;
	url: URL;
	request: Request;
	fetcher?: typeof fetch;
}

const TOKEN_TTL_MS = 45 * 60_000;
const GET_CACHE_TTL_MS = 30_000;
const MAX_RESPONSE_CACHE = 64;
const UPSTREAM_TIMEOUT_MS = 12_000;

const tokenCache = new Map<string, CachedToken>();
const tokenInFlight = new Map<string, Promise<string | null>>();
const responseCache = new Map<string, CachedResponse>();
const inFlightGets = new Map<string, Promise<UpstreamPayload>>();
const serviceGeneration = new Map<string, number>();
let warmupStarted = false;

export function clearTokenCacheForTests(): void {
	tokenCache.clear();
	tokenInFlight.clear();
}

export function clearResponseCacheForTests(): void {
	responseCache.clear();
	inFlightGets.clear();
	serviceGeneration.clear();
	warmupStarted = false;
}

export function sanitizeProxyPath(rawPath: string): string | null {
	if (rawPath.includes('\\') || rawPath.includes('\0') || /%2e|%5c/i.test(rawPath)) {
		return null;
	}
	const trimmed = rawPath.replace(/^\/+/, '');
	const segments = trimmed.split('/').filter((s) => s.length > 0);
	for (const seg of segments) {
		if (seg === '.' || seg === '..') return null;
	}
	return segments.join('/');
}

export async function getServiceIdToken(
	audience: string,
	fetcher: typeof fetch = globalThis.fetch,
	isCloudRun = Boolean(process.env.K_SERVICE)
): Promise<string | null> {
	if (!isCloudRun || !audience) return null;

	const now = Date.now();
	const cached = tokenCache.get(audience);
	if (cached && cached.expiresAt > now) {
		return cached.token;
	}

	const existing = tokenInFlight.get(audience);
	if (existing) {
		return existing;
	}

	const metadataUrl =
		'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity' +
		`?audience=${encodeURIComponent(audience)}`;

	const inflight = (async (): Promise<string | null> => {
		try {
			const res = await fetcher(metadataUrl, {
				headers: { 'Metadata-Flavor': 'Google' },
				signal: AbortSignal.timeout(4000)
			});
			if (!res.ok) return null;
			const token = (await res.text()).trim();
			if (!token) return null;
			tokenCache.set(audience, { token, expiresAt: Date.now() + TOKEN_TTL_MS });
			return token;
		} catch {
			return null;
		} finally {
			tokenInFlight.delete(audience);
		}
	})();

	tokenInFlight.set(audience, inflight);
	return inflight;
}

export async function fetchServiceHealth(
	_serviceName: string,
	serviceUrl: string,
	fetcher: typeof fetch = globalThis.fetch
): Promise<{ configured: boolean; ok: boolean; status?: number }> {
	const cleanUrl = serviceUrl.trim().replace(/\/+$/, '');
	if (!cleanUrl) return { configured: false, ok: false };
	const headers = new Headers({ accept: 'application/json' });
	const token = await getServiceIdToken(cleanUrl, fetcher);
	if (token) headers.set('authorization', `Bearer ${token}`);

	try {
		const res = await fetcher(`${cleanUrl}/health`, {
			headers,
			signal: AbortSignal.timeout(8000)
		});
		return { configured: true, ok: res.ok, status: res.status };
	} catch {
		return { configured: true, ok: false };
	}
}

/**
 * Warm configured private upstreams ONLY when running on Cloud Run in studio mode
 * for an authenticated owner session (never wake private backends on public traffic).
 */
export async function warmUpstreams(
	serviceUrls: readonly string[],
	isAuthenticatedOwner: boolean,
	fetcher: typeof fetch = globalThis.fetch
): Promise<void> {
	if (!isAuthenticatedOwner || !process.env.K_SERVICE) return;
	if ((process.env.APP_MODE ?? 'web').trim().toLowerCase() !== 'studio') return;
	if (warmupStarted) return;
	warmupStarted = true;
	const unique = Array.from(new Set(serviceUrls.map((u) => u.trim()).filter(Boolean)));
	await Promise.allSettled(unique.map((u) => fetchServiceHealth(u, u, fetcher)));
}

function evictServiceCache(serviceName: string): void {
	serviceGeneration.set(serviceName, (serviceGeneration.get(serviceName) ?? 0) + 1);
	const prefix = `${serviceName}:`;
	for (const k of responseCache.keys()) {
		if (k.startsWith(prefix)) responseCache.delete(k);
	}
	for (const k of inFlightGets.keys()) {
		if (k.startsWith(prefix)) inFlightGets.delete(k);
	}
}

function storeCachedGet(cacheKey: string, entry: CachedResponse): void {
	if (responseCache.size >= MAX_RESPONSE_CACHE) {
		const now = Date.now();
		for (const [k, v] of responseCache.entries()) {
			if (v.expiresAt <= now) responseCache.delete(k);
		}
		if (responseCache.size >= MAX_RESPONSE_CACHE) {
			const first = responseCache.keys().next().value;
			if (first !== undefined) responseCache.delete(first);
		}
	}
	responseCache.set(cacheKey, entry);
}

/**
 * Reusable OIDC BFF reverse-proxy helper for future standalone private `<project>-api`
 * Cloud Run microservices. Enforces auth BEFORE minting tokens or checking cache,
 * partitions private traffic away from the in-memory GET cache, and fails gracefully.
 */
export async function proxyServiceRequest(options: ProxyRequestOptions): Promise<Response> {
	const {
		serviceName,
		access,
		isAuthenticatedOwner,
		method,
		url,
		request,
		fetcher = globalThis.fetch
	} = options;
	const serviceUrl = options.serviceUrl.trim().replace(/\/+$/, '');

	// 1. Fail closed BEFORE touching cache or minting OIDC tokens.
	if (access === 'private' && !isAuthenticatedOwner) {
		return json(
			{ detail: 'Owner authentication required.' },
			{ status: 401, headers: { 'Cache-Control': 'private, no-store, max-age=0' } }
		);
	}

	const cleanPath = sanitizeProxyPath(options.path);
	if (cleanPath === null) {
		return json(
			{ detail: 'Invalid proxy path.' },
			{ status: 400, headers: { 'Cache-Control': 'private, no-store, max-age=0' } }
		);
	}

	if (!serviceUrl) {
		return json(
			{ detail: `${serviceName} backend is not configured.` },
			{ status: 503, headers: { 'Cache-Control': 'private, no-store, max-age=0' } }
		);
	}

	const isCacheablePublicGet = access === 'public' && method === 'GET' && !isAuthenticatedOwner;
	const target = `${serviceUrl}/api/${cleanPath}${url.search}`;
	const cacheKey = `${serviceName}:public:${cleanPath}${url.search}`;

	if (isCacheablePublicGet) {
		const cached = responseCache.get(cacheKey);
		if (cached && cached.expiresAt > Date.now()) {
			const resHeaders = new Headers();
			if (cached.contentType) resHeaders.set('content-type', cached.contentType);
			resHeaders.set('x-spotlight-proxy-cache', 'hit');
			return new Response(cached.body, {
				status: cached.status,
				statusText: cached.statusText,
				headers: resHeaders
			});
		}
	} else if (method !== 'GET') {
		evictServiceCache(serviceName);
	}

	const reqBody = method === 'POST' || method === 'PUT' ? await request.text() : undefined;

	const sendOnce = async (forceRefreshToken: boolean): Promise<Response> => {
		if (forceRefreshToken) tokenCache.delete(serviceUrl);
		const headers = new Headers();
		const contentType = request.headers.get('content-type');
		if (contentType) headers.set('content-type', contentType);
		const accept = request.headers.get('accept');
		if (accept) headers.set('accept', accept);

		const token = await getServiceIdToken(serviceUrl, fetcher);
		if (token) headers.set('authorization', `Bearer ${token}`);

		return fetcher(target, {
			method,
			headers,
			body: reqBody,
			signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
		});
	};

	const executeUpstream = async (): Promise<UpstreamPayload> => {
		const genAtStart = serviceGeneration.get(serviceName) ?? 0;
		let upstream = await sendOnce(false);
		if ((upstream.status === 401 || upstream.status === 403) && Boolean(process.env.K_SERVICE)) {
			upstream = await sendOnce(true);
		}
		const payload: UpstreamPayload = {
			status: upstream.status,
			statusText: upstream.statusText,
			contentType: upstream.headers.get('content-type'),
			contentDisposition: upstream.headers.get('content-disposition'),
			body: await upstream.text(),
			ok: upstream.ok
		};
		if (
			isCacheablePublicGet &&
			payload.ok &&
			(serviceGeneration.get(serviceName) ?? 0) === genAtStart
		) {
			storeCachedGet(cacheKey, {
				status: payload.status,
				statusText: payload.statusText,
				contentType: payload.contentType,
				body: payload.body,
				expiresAt: Date.now() + GET_CACHE_TTL_MS
			});
		}
		return payload;
	};

	const toResponse = (payload: UpstreamPayload): Response => {
		const resHeaders = new Headers();
		if (payload.contentType) resHeaders.set('content-type', payload.contentType);
		if (payload.contentDisposition) {
			resHeaders.set('content-disposition', payload.contentDisposition);
		}
		if (access === 'private' || isAuthenticatedOwner) {
			resHeaders.set('Cache-Control', 'private, no-store, max-age=0');
			resHeaders.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
			resHeaders.set('Referrer-Policy', 'no-referrer');
		}
		return new Response(payload.body, {
			status: payload.status,
			statusText: payload.statusText,
			headers: resHeaders
		});
	};

	try {
		if (isCacheablePublicGet) {
			let inflight = inFlightGets.get(cacheKey);
			if (!inflight) {
				inflight = executeUpstream().finally(() => {
					if (inFlightGets.get(cacheKey) === inflight) {
						inFlightGets.delete(cacheKey);
					}
				});
				inFlightGets.set(cacheKey, inflight);
			}
			return toResponse(await inflight);
		}

		return toResponse(await executeUpstream());
	} catch (err) {
		const isTimeout =
			typeof DOMException !== 'undefined' &&
			err instanceof DOMException &&
			(err.name === 'TimeoutError' || err.name === 'AbortError');
		const message = err instanceof Error ? err.message : 'Upstream service unreachable';
		return json(
			{ detail: `${serviceName} upstream error: ${message}` },
			{
				status: isTimeout ? 504 : 503,
				headers: { 'Cache-Control': 'private, no-store, max-age=0' }
			}
		);
	}
}
