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

	it('bundles all 4 career-arc mineral-slate WebP plates under static/images/home/', () => {
		const homeDir = path.resolve(process.cwd(), 'static/images/home');
		const expected = [
			'arc-01-metabolomics.webp',
			'arc-02-genomics.webp',
			'arc-03-foundation-models.webp',
			'arc-04-local-systems.webp'
		];
		for (const file of expected) {
			expect(existsSync(path.join(homeDir, file)), `missing ${file}`).toBe(true);
		}
	});
});
