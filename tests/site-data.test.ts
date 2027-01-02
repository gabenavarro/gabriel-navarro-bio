import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GOOGLE_SCHOLAR_URL, NAV_LINKS, PERSON_SAME_AS, SOCIAL_LINKS } from '#lib/data/site.js';

describe('site configuration', () => {
	it('exports navigation, social links, and Person sameAs profiles', () => {
		expect(NAV_LINKS.map((l) => l.href)).toEqual(['/projects', '/blogs', '/cv']);
		expect(SOCIAL_LINKS.length).toBe(4);
		expect(SOCIAL_LINKS).toContainEqual({ label: 'Google Scholar', href: GOOGLE_SCHOLAR_URL });
		expect(PERSON_SAME_AS).toContain(GOOGLE_SCHOLAR_URL);
	});

	it('bundles dual-mode hero and all 4 career-arc scientific WebP plates under static/images/', () => {
		const imagesDir = path.resolve(process.cwd(), 'static/images');
		const expected = [
			'hero/hero-centerpiece.webp',
			'hero/hero-centerpiece-dark.webp',
			'home/arc-01-metabolomics.webp',
			'home/arc-02-genomics.webp',
			'home/arc-03-foundation-models.webp',
			'home/arc-04-local-systems.webp'
		];
		for (const file of expected) {
			expect(existsSync(path.join(imagesDir, file)), `missing ${file}`).toBe(true);
		}
	});
});
