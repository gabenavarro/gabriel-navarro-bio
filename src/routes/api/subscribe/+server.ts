import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getEngagementStore, isValidEmail } from '#lib/server/engagement-store.js';
import { checkRateLimit, resolveClientIp } from '#lib/server/rate-limit.js';

export const prerender = false;

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const ip = resolveClientIp(request, getClientAddress);

	const rate = checkRateLimit(`subscribe:${ip}`, 5, 300_000);
	if (!rate.allowed) {
		return json(
			{ error: 'Too many attempts. Please try again later.' },
			{ status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
		);
	}

	let payload: { email?: unknown; website?: unknown };
	try {
		payload = (await request.json()) as { email?: unknown; website?: unknown };
	} catch {
		return json({ error: 'Invalid JSON request body' }, { status: 400 });
	}

	// Silent honeypot for naive bots
	if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
		return json({ ok: true, alreadySubscribed: false });
	}

	const email = isValidEmail(payload.email);
	if (!email) {
		return json({ error: 'Please enter a valid email address.' }, { status: 400 });
	}

	try {
		const res = await getEngagementStore().subscribe(email);
		return json(res);
	} catch (err) {
		console.error('[subscribe] Failed to save subscriber:', err);
		return json({ error: 'Subscription service temporarily unavailable.' }, { status: 503 });
	}
};
