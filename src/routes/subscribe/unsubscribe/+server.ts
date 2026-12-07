import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getEngagementStore } from '#lib/server/engagement-store.js';
import { verifySubscriptionToken } from '#lib/server/subscription-tokens.js';

export const prerender = false;

export const POST: RequestHandler = async ({ url }) => {
	const verified = verifySubscriptionToken(url.searchParams.get('token'), 'unsubscribe');
	if (!verified) {
		return json(
			{ ok: false, error: 'Invalid unsubscribe token.' },
			{ status: 400, headers: { 'Cache-Control': 'no-store' } }
		);
	}

	try {
		await getEngagementStore().unsubscribe(verified.email);
		return json(
			{ ok: true, status: 'unsubscribed' },
			{ status: 200, headers: { 'Cache-Control': 'no-store' } }
		);
	} catch (err) {
		console.error('[subscribe/unsubscribe] Failed RFC 8058 unsubscribe:', err);
		return json(
			{ ok: false, error: 'Subscription service temporarily unavailable.' },
			{ status: 503, headers: { 'Cache-Control': 'no-store' } }
		);
	}
};
