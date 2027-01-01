import { SITE_URL } from '#lib/data/site.js';
import type { BlogPost } from '#lib/server/blog-frontmatter.js';

function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

function formatLastMod(dateStr: string): string | null {
	const ms = Date.parse(dateStr);
	if (Number.isNaN(ms)) return null;
	return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Render a standard XML sitemap for public static routes, active blog posts,
 * and optional promoted public project slugs.
 */
export function buildSitemapXml(
	posts: BlogPost[],
	siteUrl = SITE_URL,
	publicProjectSlugs: string[] = []
): string {
	const staticRoutes = [
		{ path: '/', priority: '1.0', changefreq: 'monthly' },
		{ path: '/blogs', priority: '0.9', changefreq: 'weekly' },
		{ path: '/cv', priority: '0.9', changefreq: 'monthly' },
		{ path: '/projects', priority: '0.9', changefreq: 'monthly' }
	];

	const urls = [
		...staticRoutes.map(
			(route) => `  <url>
    <loc>${escapeXml(`${siteUrl}${route.path === '/' ? '/' : route.path}`)}</loc>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`
		),
		...publicProjectSlugs.map(
			(slug) => `  <url>
    <loc>${escapeXml(`${siteUrl}/projects/${slug}`)}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`
		),
		...posts.map((post) => {
			const loc = post.slug ? `${siteUrl}/blogs/slug/${post.slug}` : `${siteUrl}/blogs/${post.id}`;
			const lastmod = formatLastMod(post.date);
			return `  <url>
    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`;
		})
	];

	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
}

export function isRobotsDisallowAll(env: NodeJS.ProcessEnv = process.env): boolean {
	const appMode = (env.APP_MODE ?? 'web').trim().toLowerCase();
	const requireOwner = ['1', 'true', 'yes'].includes(
		(env.SITE_REQUIRE_OWNER_AUTH ?? '').trim().toLowerCase()
	);
	const rawAppEnv = (env.APP_ENV ?? '').trim().toLowerCase();
	const nonProdEnv = Boolean(rawAppEnv) && rawAppEnv !== 'production';
	return appMode === 'studio' || requireOwner || nonProdEnv;
}

/**
 * Render dynamic robots.txt so staging/studio disallow all crawlers while
 * production allows public content and hides generic internal route prefixes.
 */
export function buildRobotsTxt(
	options: string | { siteUrl?: string; disallowAll?: boolean } = SITE_URL
): string {
	const siteUrl = typeof options === 'string' ? options : (options.siteUrl ?? SITE_URL);
	const disallowAll = typeof options === 'string' ? false : Boolean(options.disallowAll);

	if (disallowAll) {
		return `User-agent: *
Disallow: /
`;
	}

	return `User-agent: *
Allow: /
Disallow: /api/
Disallow: /auth/
Disallow: /studio/
Disallow: /private/

Sitemap: ${siteUrl}/sitemap.xml
`;
}
