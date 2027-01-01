import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getEffectivePublicPostSummaries } from '#lib/server/blogs.js';
import { getEngagementStore } from '#lib/server/engagement-store.js';
import type { PostStats } from '#lib/types/engagement.js';

export const prerender = false;

export const GET: RequestHandler = async () => {
	// Explicitly ignore locals.user so summary counts never leak private/draft IDs.
	try {
		const [summary, publicPosts] = await Promise.all([
			getEngagementStore().getSummary(),
			getEffectivePublicPostSummaries()
		]);
		const publicIds = new Set(publicPosts.map((p) => p.id.toLowerCase()));
		const filtered: Record<string, PostStats> = {};
		for (const [id, stats] of Object.entries(summary)) {
			if (publicIds.has(id.toLowerCase())) {
				filtered[id] = stats;
			}
		}
		return json(filtered, {
			headers: {
				'Cache-Control': 'public, max-age=15'
			}
		});
	} catch (err) {
		console.error('[engagement/summary] Failed to load summary:', err);
		return json({}, { headers: { 'Cache-Control': 'no-store' } });
	}
};
