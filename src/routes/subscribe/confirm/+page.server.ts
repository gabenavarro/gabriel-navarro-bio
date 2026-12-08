import type { PageServerLoad } from './$types';
import { getEngagementStore } from '#lib/server/engagement-store.js';
import { verifySubscriptionToken } from '#lib/server/subscription-tokens.js';

export const prerender = false;

export const load: PageServerLoad = async ({ url, setHeaders }) => {
	setHeaders({ 'Cache-Control': 'no-store' });

	const verified = verifySubscriptionToken(url.searchParams.get('token'), 'confirm');
	if (!verified) {
		return { state: 'invalid' as const };
	}

	try {
		const res = await getEngagementStore().confirmSubscription(verified.email);
		if (res.ok && res.status === 'active') {
			return { state: 'confirmed' as const, email: verified.email };
		}
		if (res.status === 'unsubscribed') {
			return { state: 'unsubscribed' as const, email: verified.email };
		}
		return { state: 'invalid' as const };
	} catch (err) {
		console.error('[subscribe/confirm] Failed to confirm subscription:', err);
		return { state: 'error' as const };
	}
};
