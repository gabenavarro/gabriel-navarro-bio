import type { Handle } from '@sveltejs/kit/hooks';
import { SESSION_COOKIE_NAME, verifySessionToken } from '#lib/server/auth.js';

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE_NAME);
	event.locals.user = verifySessionToken(token);
	return resolve(event);
};
