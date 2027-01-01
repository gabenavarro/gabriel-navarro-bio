import { describe, expect, it } from 'vitest';
import { GOOGLE_SCHOLAR_URL, NAV_LINKS, PERSON_SAME_AS, SOCIAL_LINKS } from '#lib/data/site.js';

describe('site configuration', () => {
	it('exports navigation, social links, and Person sameAs profiles', () => {
		expect(NAV_LINKS.map((l) => l.href)).toEqual(['/projects', '/blogs', '/cv']);
		expect(SOCIAL_LINKS.length).toBe(4);
		expect(SOCIAL_LINKS).toContainEqual({ label: 'Google Scholar', href: GOOGLE_SCHOLAR_URL });
		expect(PERSON_SAME_AS).toContain(GOOGLE_SCHOLAR_URL);
	});
});
