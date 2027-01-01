import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isPostCurrentlyPublic } from '#lib/server/blogs.js';
import { getEngagementStore, isValidPostId } from '#lib/server/engagement-store.js';

export const prerender = false;

export const DELETE: RequestHandler = async ({ params, locals }) => {
	if (!isValidPostId(params.id) || !params.commentId.trim()) {
		return json({ error: 'Invalid identifier' }, { status: 400 });
	}
	if (!(await isPostCurrentlyPublic(params.id))) {
		return json({ error: 'Post not found' }, { status: 404 });
	}

	if (!locals.user) {
		return json({ error: 'Authentication required.' }, { status: 401 });
	}

	try {
		const result = await getEngagementStore().deleteComment(
			params.id,
			params.commentId,
			locals.user
		);
		if (result.forbidden) {
			return json({ error: 'You do not have permission to delete this comment.' }, { status: 403 });
		}
		if (!result.deleted) {
			return json({ error: 'Comment not found.' }, { status: 404 });
		}
		return json({ deleted: true });
	} catch (err) {
		console.error('[engagement/comments/delete] Failed to delete comment:', err);
		return json({ error: 'Engagement database unavailable' }, { status: 503 });
	}
};
