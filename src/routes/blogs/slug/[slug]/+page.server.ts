import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageServerLoad } from './$types';
import {
	getAdjacentPosts,
	getAllPosts,
	getPostBySlug,
	getRelatedPosts
} from '#lib/server/blogs.js';

export const entries: EntryGenerator = async () => {
	const posts = await getAllPosts({ includeDisabled: false });
	return posts.map((p) => ({ slug: p.slug }));
};

export const load: PageServerLoad = async ({ params }) => {
	const post = await getPostBySlug(params.slug);
	if (!post) {
		error(404, 'Post not found');
	}
	const [{ prev, next }, related] = await Promise.all([
		getAdjacentPosts(post.id),
		getRelatedPosts(post.id, 3)
	]);
	const { body: _rawBody, ...clientPost } = post;
	void _rawBody;
	return { post: clientPost, prev, next, related };
};
