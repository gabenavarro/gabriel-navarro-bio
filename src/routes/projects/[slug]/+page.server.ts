import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { readProjectManifest, sanitizeArtifactPath } from '#lib/server/artifacts.js';
import { getVisibilityStore, resolveEffectiveVisibility } from '#lib/server/visibility.js';

export const prerender = false;

export const load: PageServerLoad = async ({ params }) => {
	const slug = sanitizeArtifactPath(params.slug);
	if (!slug || slug.includes('/')) {
		error(404, 'Project not found');
	}

	const visDoc = await getVisibilityStore().getDoc('project', slug);
	const effectiveVisibility = resolveEffectiveVisibility('private', visDoc);
	if (effectiveVisibility !== 'public') {
		error(404, 'Project not found');
	}

	const manifest = await readProjectManifest<Record<string, unknown>>(slug, 'public');
	if (!manifest) {
		error(404, 'Project not found');
	}

	return { slug, manifest };
};
