const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Enforces strict same-origin CSRF protection across ALL mutating methods
 * (including application/json) in production, while granting a narrow exception
 * for RFC 8058 one-click unsubscribe POSTs authenticated by HMAC-signed URL
 * tokens (mail clients send these without an Origin header).
 */
export function isCsrfRequestForbidden(request: Request, url: URL, isProd: boolean): boolean {
	if (!isProd) return false;

	const method = request.method.toUpperCase();
	if (!MUTATING_METHODS.has(method)) return false;

	if (method === 'POST' && url.pathname === '/subscribe/unsubscribe') {
		return false;
	}

	const secFetchSite = request.headers.get('sec-fetch-site')?.trim().toLowerCase();
	if (secFetchSite === 'cross-site') {
		return true;
	}

	return request.headers.get('origin') !== url.origin;
}
