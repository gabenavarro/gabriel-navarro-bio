import { describe, expect, it } from 'vitest';
import {
	categoryClass,
	GOOGLE_SCHOLAR_URL,
	NAV_LINKS,
	PERSON_SAME_AS,
	SOCIAL_LINKS
} from '#lib/data/site.js';

describe('site configuration', () => {
	it('maps known category tags and falls back to cat-neutral', () => {
		expect(categoryClass('genomics')).toBe('cat-omics');
		expect(categoryClass('Machine-Learning')).toBe('cat-ml');
		expect(categoryClass('docker')).toBe('cat-infra');
		expect(categoryClass('visualization')).toBe('cat-viz');
		expect(categoryClass('unknown-tag')).toBe('cat-neutral');
	});

	it('exports navigation, social links, and Person sameAs profiles', () => {
		expect(NAV_LINKS.map((l) => l.href)).toEqual(['/projects', '/blogs', '/cv']);
		expect(SOCIAL_LINKS.length).toBe(4);
		expect(SOCIAL_LINKS).toContainEqual({ label: 'Google Scholar', href: GOOGLE_SCHOLAR_URL });
		expect(PERSON_SAME_AS).toContain(GOOGLE_SCHOLAR_URL);
	});
});
