import type { RequestHandler } from './$types';
import { listProjectManifestSummaries } from '#lib/server/artifacts.js';
import { getEffectivePublicPosts } from '#lib/server/blogs.js';
import { buildSitemapXml } from '#lib/server/seo.js';
import { getVisibilityStore, resolveEffectiveVisibility } from '#lib/server/visibility.js';

export const prerender = false;

export const GET: RequestHandler = async () => {
	// Explicitly ignore locals.user so private/draft URLs never appear in sitemap.xml.
	const [posts, publicManifests, visMap] = await Promise.all([
		getEffectivePublicPosts(),
		listProjectManifestSummaries('public'),
		getVisibilityStore().getSnapshot()
	]);
	const publicProjectSlugs = publicManifests
		.filter(
			(m) => resolveEffectiveVisibility('public', visMap.get(`project:${m.slug}`)) === 'public'
		)
		.map((m) => m.slug);

	const xml = buildSitemapXml(posts, undefined, publicProjectSlugs);
	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=300, stale-while-revalidate=60'
		}
	});
};
