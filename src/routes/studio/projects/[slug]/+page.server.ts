import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { readProjectManifest, sanitizeArtifactPath } from '#lib/server/artifacts.js';
import { getVisibilityStore, resolveEffectiveVisibility } from '#lib/server/visibility.js';

export const prerender = false;

export const load: PageServerLoad = async ({ params, locals, setHeaders }) => {
	setHeaders({
		'Cache-Control': 'private, no-store, max-age=0',
		'X-Robots-Tag': 'noindex, nofollow, noarchive',
		'Referrer-Policy': 'no-referrer'
	});

	if (!locals.isVaultOwner) {
		redirect(302, `/auth/google?returnTo=${encodeURIComponent(`/studio/projects/${params.slug}`)}`);
	}

	const slug = sanitizeArtifactPath(params.slug);
	if (!slug || slug.includes('/')) {
		error(404, 'Project not found');
	}

	const manifest =
		(await readProjectManifest<Record<string, unknown>>(slug, 'private')) ??
		(await readProjectManifest<Record<string, unknown>>(slug, 'public'));
	if (!manifest) {
		error(404, 'Project manifest not found');
	}

	const visDoc = await getVisibilityStore().getDoc('project', slug);
	const effectiveVisibility = resolveEffectiveVisibility('private', visDoc);

	return { slug, manifest, effectiveVisibility };
};
