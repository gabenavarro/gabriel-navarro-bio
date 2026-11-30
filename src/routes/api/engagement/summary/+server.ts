import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getEngagementStore } from '#lib/server/engagement-store.js';

export const prerender = false;

export const GET: RequestHandler = async () => {
	try {
		const summary = await getEngagementStore().getSummary();
		return json(summary, {
			headers: {
				'Cache-Control': 'private, max-age=15'
			}
		});
	} catch (err) {
		console.error('[engagement/summary] Failed to load summary:', err);
		return json({}, { headers: { 'Cache-Control': 'no-store' } });
	}
};
