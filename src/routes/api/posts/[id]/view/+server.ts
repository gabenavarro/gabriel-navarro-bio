import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isPostCurrentlyPublic } from '#lib/server/blogs.js';
import { getEngagementStore, isValidPostId } from '#lib/server/engagement-store.js';
import { checkRateLimit, resolveClientIp } from '#lib/server/rate-limit.js';

export const prerender = false;

export const POST: RequestHandler = async ({ params, request, getClientAddress }) => {
	if (!isValidPostId(params.id)) {
		return json({ error: 'Invalid post identifier' }, { status: 400 });
	}
	if (!(await isPostCurrentlyPublic(params.id))) {
		return json({ error: 'Post not found' }, { status: 404 });
	}

	const ip = resolveClientIp(request, getClientAddress);

	const ipRate = checkRateLimit(`view-ip:${ip}`, 60, 60_000);
	if (!ipRate.allowed) {
		return json(
			{ error: 'Too many requests' },
			{ status: 429, headers: { 'Retry-After': String(ipRate.retryAfterSeconds) } }
		);
	}

	const rate = checkRateLimit(`view:${ip}:${params.id}`, 10, 60_000);
	if (!rate.allowed) {
		return json(
			{ error: 'Too many requests' },
			{ status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
		);
	}

	try {
		const result = await getEngagementStore().incrementView(params.id);
		return json(result);
	} catch (err) {
		console.error('[engagement/view] Failed to record view:', err);
		return json({ error: 'Engagement database unavailable' }, { status: 503 });
	}
};
