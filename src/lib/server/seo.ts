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
 * Render a standard XML sitemap for static routes and active blog posts.
 */
export function buildSitemapXml(posts: BlogPost[], siteUrl = SITE_URL): string {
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

/**
 * Render robots.txt pointing crawlers to sitemap.xml.
 */
export function buildRobotsTxt(siteUrl = SITE_URL): string {
	return `User-agent: *
Allow: /
Disallow: /api/
Disallow: /auth/

Sitemap: ${siteUrl}/sitemap.xml
`;
}
