import { describe, expect, it } from 'vitest';
import { getAllPosts } from '#lib/server/blogs.js';
import { buildRobotsTxt, buildSitemapXml } from '#lib/server/seo.js';

describe('seo endpoints', () => {
	it('builds valid sitemap.xml with static routes and all active blog posts', async () => {
		const posts = await getAllPosts({ includeDisabled: false });
		const xml = buildSitemapXml(posts);

		expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
		expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
		expect(xml).toContain('<loc>https://gabriel.navarro.bio/</loc>');
		expect(xml).toContain('<loc>https://gabriel.navarro.bio/blogs</loc>');
		expect(xml).toContain('<loc>https://gabriel.navarro.bio/cv</loc>');
		expect(xml).toContain('<loc>https://gabriel.navarro.bio/projects</loc>');
		for (const post of posts) {
			expect(xml).toContain(`<loc>https://gabriel.navarro.bio/blogs/slug/${post.slug}</loc>`);
		}
		expect(xml).toContain('<lastmod>2026-05-06</lastmod>');
	});

	it('builds robots.txt pointing to sitemap.xml', () => {
		const txt = buildRobotsTxt();
		expect(txt).toContain('User-agent: *');
		expect(txt).toContain('Allow: /');
		expect(txt).toContain('Sitemap: https://gabriel.navarro.bio/sitemap.xml');
	});
});
