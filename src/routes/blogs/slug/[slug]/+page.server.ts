import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getAdjacentPosts, getEffectivePostBySlug, getRelatedPosts } from '#lib/server/blogs.js';

export const load: PageServerLoad = async ({ params }) => {
	// Public blog route strictly serves effective public posts (uniform 404 for drafts/private).
	const post = await getEffectivePostBySlug(params.slug, { allowPrivate: false });
	if (!post) {
		error(404, 'Post not found');
	}
	const [{ prev, next }, related] = await Promise.all([
		getAdjacentPosts(post.id, { publicOnly: true }),
		getRelatedPosts(post.id, 3, { publicOnly: true })
	]);
	const { body: _rawBody, effectiveVisibility: _ev, validationIssues: _vi, ...clientPost } = post;
	void _rawBody;
	void _ev;
	void _vi;
	return { post: clientPost, prev, next, related };
};
