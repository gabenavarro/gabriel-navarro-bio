import type { PageServerLoad } from './$types';
import { getEngagementStore } from '#lib/server/engagement-store.js';
import { verifySubscriptionToken } from '#lib/server/subscription-tokens.js';

export const prerender = false;

export const load: PageServerLoad = async ({ url, setHeaders }) => {
	setHeaders({ 'Cache-Control': 'no-store' });

	const verified = verifySubscriptionToken(url.searchParams.get('token'), 'unsubscribe');
	if (!verified) {
		return { state: 'invalid' as const };
	}

	try {
		await getEngagementStore().unsubscribe(verified.email);
		return { state: 'unsubscribed' as const, email: verified.email };
	} catch (err) {
		console.error('[subscribe/unsubscribe] Failed to unsubscribe:', err);
		return { state: 'error' as const };
	}
};
