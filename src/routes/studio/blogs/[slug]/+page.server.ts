import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getEffectivePostBySlug } from '#lib/server/blogs.js';

export const prerender = false;

export const load: PageServerLoad = async ({ params, locals, setHeaders }) => {
	setHeaders({
		'Cache-Control': 'private, no-store, max-age=0',
		'X-Robots-Tag': 'noindex, nofollow, noarchive',
		'Referrer-Policy': 'no-referrer'
	});

	if (!locals.isVaultOwner) {
		redirect(302, `/auth/google?returnTo=${encodeURIComponent(`/studio/blogs/${params.slug}`)}`);
	}

	const post = await getEffectivePostBySlug(params.slug, { allowPrivate: true });
	if (!post) {
		error(404, 'Post not found');
	}

	const { body: _rawBody, validationIssues, effectiveVisibility, ...clientPost } = post;
	void _rawBody;
	return {
		post: clientPost,
		effectiveVisibility,
		validationIssues: validationIssues ?? []
	};
};
