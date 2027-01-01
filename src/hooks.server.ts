import type { Handle } from '@sveltejs/kit/hooks';
import { readVerifiedSessionFromCookies } from '#lib/server/auth.js';
import { isCsrfRequestForbidden } from '#lib/server/csrf.js';

const OWNER_GATE_ALLOWED_PATHS = new Set([
	'/auth/google',
	'/auth/google/callback',
	'/auth/logout',
	'/robots.txt',
	'/api/health'
]);

function isNonProdOrPrivateSurface(): boolean {
	const appMode = (process.env.APP_MODE ?? 'web').trim().toLowerCase();
	const requireOwner = ['1', 'true', 'yes'].includes(
		(process.env.SITE_REQUIRE_OWNER_AUTH ?? '').trim().toLowerCase()
	);
	const rawAppEnv = (process.env.APP_ENV ?? '').trim().toLowerCase();
	const isNonProdEnv = Boolean(rawAppEnv) && rawAppEnv !== 'production';
	return appMode === 'studio' || requireOwner || isNonProdEnv;
}

function requiresOwnerAuthGate(): boolean {
	const appMode = (process.env.APP_MODE ?? 'web').trim().toLowerCase();
	const requireOwner = ['1', 'true', 'yes'].includes(
		(process.env.SITE_REQUIRE_OWNER_AUTH ?? '').trim().toLowerCase()
	);
	return appMode === 'studio' || requireOwner;
}

function withNoIndex(response: Response): Response {
	if (!response.headers.has('X-Robots-Tag')) {
		response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
	}
	return response;
}

export const handle: Handle = async ({ event, resolve }) => {
	const nonProdOrPrivate = isNonProdOrPrivateSurface();

	if (isCsrfRequestForbidden(event.request, event.url, process.env.NODE_ENV === 'production')) {
		const message = `Cross-site ${event.request.method} requests are forbidden`;
		const resp =
			event.request.headers.get('accept')?.includes('application/json') ||
			event.url.pathname.startsWith('/api/')
				? Response.json({ message }, { status: 403 })
				: new Response(message, { status: 403 });
		return nonProdOrPrivate ? withNoIndex(resp) : resp;
	}

	const session = readVerifiedSessionFromCookies(event.cookies);
	event.locals.user = session?.user ?? null;
	event.locals.isVaultOwner = session?.isVaultOwner ?? false;
	event.locals.sessionIat = session?.sessionIat ?? null;

	const pathname = event.url.pathname;
	if (
		requiresOwnerAuthGate() &&
		!OWNER_GATE_ALLOWED_PATHS.has(pathname) &&
		!event.locals.isVaultOwner
	) {
		if (pathname.startsWith('/api/')) {
			return withNoIndex(
				Response.json(
					{ error: 'Owner authentication required' },
					{
						status: 401,
						headers: { 'Cache-Control': 'private, no-store, max-age=0' }
					}
				)
			);
		}
		const returnTo = `${pathname}${event.url.search}`;
		return withNoIndex(
			new Response(null, {
				status: 302,
				headers: {
					Location: `/auth/google?returnTo=${encodeURIComponent(returnTo)}`,
					'Cache-Control': 'private, no-store, max-age=0'
				}
			})
		);
	}

	const response = await resolve(event);
	if (pathname.startsWith('/auth/') && !response.headers.has('Cache-Control')) {
		response.headers.set('Cache-Control', 'no-store');
	}
	return nonProdOrPrivate ? withNoIndex(response) : response;
};
