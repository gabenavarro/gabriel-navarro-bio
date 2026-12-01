import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageServerLoad } from './$types';
import { getAdjacentPosts, getAllPosts, getPostBySlug } from '#lib/server/blogs.js';

export const entries: EntryGenerator = async () => {
	const posts = await getAllPosts({ includeDisabled: false });
	return posts.map((p) => ({ slug: p.slug }));
};

export const load: PageServerLoad = async ({ params }) => {
	const post = await getPostBySlug(params.slug);
	if (!post) {
		error(404, 'Post not found');
	}
	const { prev, next } = await getAdjacentPosts(post.id);
	const { body: _rawBody, ...clientPost } = post;
	void _rawBody;
	return { post: clientPost, prev, next };
};
