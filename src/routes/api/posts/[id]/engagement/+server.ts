import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getOrCreateVisitorId } from '#lib/server/auth.js';
import { getEngagementStore, isValidPostId } from '#lib/server/engagement-store.js';

export const prerender = false;

export const GET: RequestHandler = async ({ params, locals, cookies, url }) => {
	if (!isValidPostId(params.id)) {
		return json({ error: 'Invalid post identifier' }, { status: 400 });
	}

	const vid = getOrCreateVisitorId(cookies, url.protocol === 'https:', false);
	const actorId = locals.user ? `user:${locals.user.id}` : vid ? `anon:${vid}` : null;

	try {
		const data = await getEngagementStore().getPostEngagement(params.id, actorId);
		return json(data, { headers: { 'Cache-Control': 'no-store' } });
	} catch (err) {
		console.error('[engagement/get] Failed to load post engagement:', err);
		return json(
			{
				postId: params.id,
				likes: 0,
				views: 0,
				commentsCount: 0,
				liked: false,
				comments: []
			},
			{ headers: { 'Cache-Control': 'no-store' } }
		);
	}
};
