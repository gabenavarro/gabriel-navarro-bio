import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getCanonicalSlugForPostId } from '#lib/server/post-ids.js';

export const prerender = false;

export const load: PageServerLoad = ({ params }) => {
	const slug = getCanonicalSlugForPostId(params.id);
	if (!slug) {
		error(404, 'Post not found');
	}
	redirect(301, `/blogs/slug/${slug}`);
};
