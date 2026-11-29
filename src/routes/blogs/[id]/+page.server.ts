import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageServerLoad } from './$types';
import { getAllPosts, getPostById } from '#lib/server/blogs.js';

export const entries: EntryGenerator = async () => {
	const posts = await getAllPosts({ includeDisabled: false });
	return posts.map((p) => ({ id: p.id }));
};

export const load: PageServerLoad = async ({ params }) => {
	const post = await getPostById(params.id);
	if (!post) {
		error(404, 'Post not found');
	}
	return { post };
};
