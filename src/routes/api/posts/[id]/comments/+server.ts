import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isPostCurrentlyPublic } from '#lib/server/blogs.js';
import {
	getEngagementStore,
	isValidPostId,
	validateCommentBody
} from '#lib/server/engagement-store.js';
import { checkRateLimit } from '#lib/server/rate-limit.js';

export const prerender = false;

export const POST: RequestHandler = async ({ params, locals, request }) => {
	if (!isValidPostId(params.id)) {
		return json({ error: 'Invalid post identifier' }, { status: 400 });
	}
	if (!(await isPostCurrentlyPublic(params.id))) {
		return json({ error: 'Post not found' }, { status: 404 });
	}

	if (!locals.user) {
		return json({ error: 'Authentication required to comment.' }, { status: 401 });
	}

	const rate = checkRateLimit(`comment:${locals.user.id}`, 6, 60_000);
	if (!rate.allowed) {
		return json(
			{ error: 'Please wait a moment before posting another comment.' },
			{ status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
		);
	}

	let payload: { body?: unknown; parentId?: unknown };
	try {
		payload = (await request.json()) as { body?: unknown; parentId?: unknown };
	} catch {
		return json({ error: 'Invalid JSON request body' }, { status: 400 });
	}

	const body = validateCommentBody(payload.body);
	if (!body) {
		return json({ error: 'Comment must be between 1 and 2000 characters.' }, { status: 400 });
	}

	const parentId =
		typeof payload.parentId === 'string' && payload.parentId.trim()
			? payload.parentId.trim()
			: null;

	try {
		const comment = await getEngagementStore().addComment(params.id, locals.user, body, parentId);
		return json({ comment }, { status: 201 });
	} catch (err) {
		console.error('[engagement/comments] Failed to save comment:', err);
		return json({ error: 'Engagement database unavailable' }, { status: 503 });
	}
};
