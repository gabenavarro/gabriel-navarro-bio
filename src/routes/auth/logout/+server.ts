import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { clearSessionCookie } from '#lib/server/auth.js';

export const prerender = false;

export const POST: RequestHandler = ({ url, cookies }) => {
	clearSessionCookie(cookies, url.protocol === 'https:');
	return json({ ok: true });
};
