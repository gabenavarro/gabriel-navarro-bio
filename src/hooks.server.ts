import type { Handle } from '@sveltejs/kit/hooks';
import { SESSION_COOKIE_NAME, verifySessionToken } from '#lib/server/auth.js';
import { isCsrfRequestForbidden } from '#lib/server/csrf.js';

export const handle: Handle = async ({ event, resolve }) => {
	if (isCsrfRequestForbidden(event.request, event.url, process.env.NODE_ENV === 'production')) {
		const message = `Cross-site ${event.request.method} form submissions are forbidden`;
		if (event.request.headers.get('accept') === 'application/json') {
			return Response.json({ message }, { status: 403 });
		}
		return new Response(message, { status: 403 });
	}

	const token = event.cookies.get(SESSION_COOKIE_NAME);
	event.locals.user = verifySessionToken(token);
	return resolve(event);
};
