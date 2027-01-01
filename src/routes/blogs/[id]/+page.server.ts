import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getEffectivePostById } from '#lib/server/blogs.js';
import { getCanonicalSlugForPostId } from '#lib/server/post-ids.js';

export const prerender = false;

export const load: PageServerLoad = async ({ params }) => {
	const effective = await getEffectivePostById(params.id, { allowPrivate: false });
	if (effective) {
		redirect(301, `/blogs/slug/${effective.slug}`);
	}
	const fallbackSlug = getCanonicalSlugForPostId(params.id);
	if (!fallbackSlug) {
		error(404, 'Post not found');
	}
	// If known in static map, still verify it isn't force_private via getEffectivePostById above.
	error(404, 'Post not found');
};
