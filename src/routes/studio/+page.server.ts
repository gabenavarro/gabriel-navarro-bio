import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getAppMode, listProjectManifestSummaries } from '#lib/server/artifacts.js';
import { getStudioBlogList } from '#lib/server/blogs.js';
import { getVisibilityStore, resolveEffectiveVisibility } from '#lib/server/visibility.js';

export const prerender = false;

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
	setHeaders({
		'Cache-Control': 'private, no-store, max-age=0',
		'X-Robots-Tag': 'noindex, nofollow, noarchive',
		'Referrer-Policy': 'no-referrer'
	});

	if (!locals.isVaultOwner) {
		redirect(302, '/auth/google?returnTo=%2Fstudio');
	}

	const appMode = getAppMode();
	const visStore = getVisibilityStore();
	const [blogs, privateManifests, publicManifests, visMap, auditLog] = await Promise.all([
		getStudioBlogList(),
		appMode === 'studio' ? listProjectManifestSummaries('private') : Promise.resolve([]),
		listProjectManifestSummaries('public'),
		visStore.getSnapshot(),
		visStore.listAuditLog(20)
	]);

	if (!blogs) {
		error(500, 'Failed to load catalog');
	}

	const projectsBySlug = new Map<
		string,
		{
			slug: string;
			title: string;
			subtitle: string;
			status?: string;
			tags: string[];
			source: 'private' | 'public' | 'both';
			effectiveVisibility: 'public' | 'private';
			visibilityMode: 'inherit' | 'force_private' | 'force_public';
			visibilityVersion: number;
		}
	>();

	for (const p of publicManifests) {
		const doc = visMap.get(`project:${p.slug}`);
		projectsBySlug.set(p.slug, {
			slug: p.slug,
			title: p.title,
			subtitle: p.subtitle,
			status: p.status,
			tags: p.tags,
			source: 'public',
			effectiveVisibility: resolveEffectiveVisibility('public', doc),
			visibilityMode: doc?.mode ?? 'inherit',
			visibilityVersion: doc?.version ?? 0
		});
	}

	for (const p of privateManifests) {
		const existing = projectsBySlug.get(p.slug);
		const doc = visMap.get(`project:${p.slug}`);
		projectsBySlug.set(p.slug, {
			slug: p.slug,
			title: p.title,
			subtitle: p.subtitle,
			status: p.status,
			tags: p.tags,
			source: existing ? 'both' : 'private',
			effectiveVisibility: resolveEffectiveVisibility(existing ? 'public' : 'private', doc),
			visibilityMode: doc?.mode ?? 'inherit',
			visibilityVersion: doc?.version ?? 0
		});
	}

	return {
		appMode,
		blogs,
		projects: Array.from(projectsBySlug.values()).sort((a, b) => a.title.localeCompare(b.title)),
		auditLog,
		visibilityBackend: visStore.backend
	};
};
