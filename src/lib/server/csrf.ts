const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const FORM_MEDIA_TYPES = new Set([
	'application/x-www-form-urlencoded',
	'multipart/form-data',
	'text/plain',
	'text/ping'
]);

function normalizeMediaType(contentType: string | null): string | null {
	if (!contentType) return null;
	const media = contentType.split(';')[0]?.trim().toLowerCase();
	return media || null;
}

/**
 * Enforces SvelteKit's form CSRF origin check in production while granting a
 * narrow exception for RFC 8058 one-click unsubscribe POSTs authenticated by
 * HMAC-signed URL tokens (which mail clients send without an Origin header).
 */
export function isCsrfRequestForbidden(request: Request, url: URL, isProd: boolean): boolean {
	if (!isProd) return false;

	const method = request.method.toUpperCase();
	if (!MUTATING_METHODS.has(method)) return false;

	if (method === 'POST' && url.pathname === '/subscribe/unsubscribe') {
		return false;
	}

	const mediaType = normalizeMediaType(request.headers.get('content-type'));
	const canSkipPreflight = !mediaType || FORM_MEDIA_TYPES.has(mediaType);
	if (!canSkipPreflight) return false;

	return request.headers.get('origin') !== url.origin;
}
