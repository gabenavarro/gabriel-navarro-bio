import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getOrCreateVisitorId } from '#lib/server/auth.js';
import { isPostCurrentlyPublic } from '#lib/server/blogs.js';
import { getEngagementStore, isValidPostId } from '#lib/server/engagement-store.js';
import { checkRateLimit, resolveClientIp } from '#lib/server/rate-limit.js';

export const prerender = false;

export const POST: RequestHandler = async ({
	params,
	locals,
	cookies,
	url,
	request,
	getClientAddress
}) => {
	if (!isValidPostId(params.id)) {
		return json({ error: 'Invalid post identifier' }, { status: 400 });
	}
	if (!(await isPostCurrentlyPublic(params.id))) {
		return json({ error: 'Post not found' }, { status: 404 });
	}

	const ip = resolveClientIp(request, getClientAddress);

	const ipRate = checkRateLimit(`like-ip:${ip}`, 60, 60_000);
	if (!ipRate.allowed) {
		return json(
			{ error: 'Too many requests, please wait a moment.' },
			{ status: 429, headers: { 'Retry-After': String(ipRate.retryAfterSeconds) } }
		);
	}

	const rate = checkRateLimit(`like:${ip}:${params.id}`, 30, 60_000);
	if (!rate.allowed) {
		return json(
			{ error: 'Too many requests, please wait a moment.' },
			{ status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
		);
	}

	const vid = getOrCreateVisitorId(cookies, url.protocol === 'https:', !locals.user);
	const actorId = locals.user ? `user:${locals.user.id}` : `anon:${vid ?? 'anon'}`;

	try {
		const result = await getEngagementStore().toggleLike(params.id, actorId);
		return json(result);
	} catch (err) {
		console.error('[engagement/like] Failed to toggle like:', err);
		return json({ error: 'Engagement database unavailable' }, { status: 503 });
	}
};
