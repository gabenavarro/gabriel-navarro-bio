import { describe, expect, it } from 'vitest';
import { getAllPosts } from '#lib/server/blogs.js';
import { renderOgCardPng } from '#lib/server/og.js';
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
		expect(xml).toContain('<priority>0.9</priority>');
		expect(xml).not.toContain('<priority>0.6</priority>');
		for (const post of posts) {
			expect(xml).toContain(`<loc>https://gabriel.navarro.bio/blogs/slug/${post.slug}</loc>`);
		}
		expect(xml).toContain('<lastmod>2026-06-18</lastmod>');
	});

	it('builds robots.txt pointing to sitemap.xml and disallowing internal routes', () => {
		const txt = buildRobotsTxt();
		expect(txt).toContain('User-agent: *');
		expect(txt).toContain('Allow: /');
		expect(txt).toContain('Disallow: /api/');
		expect(txt).toContain('Disallow: /auth/');
		expect(txt).toContain('Sitemap: https://gabriel.navarro.bio/sitemap.xml');
	});

	it('renders valid 1200x630 Open Graph PNG cards', async () => {
		const png = await renderOgCardPng({
			eyebrow: 'COMPUTATIONAL BIOLOGY · AI SYSTEMS',
			title: 'Gabriel Navarro, PhD',
			subtitle: 'Head of Bioinformatics & Machine Learning building 2B–8B foundation models.',
			meta: 'FOUNDATION MODELS · PROTEOMICS · AGENTIC SYSTEMS'
		});
		expect(png.byteLength).toBeGreaterThan(5000);
		expect(Array.from(png.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
	});
});
