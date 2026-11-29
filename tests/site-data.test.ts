import { describe, expect, it } from 'vitest';
import { categoryClass, NAV_LINKS, SOCIAL_LINKS } from '#lib/data/site.js';

describe('site configuration', () => {
	it('maps known category tags and falls back to cat-neutral', () => {
		expect(categoryClass('genomics')).toBe('cat-omics');
		expect(categoryClass('Machine-Learning')).toBe('cat-ml');
		expect(categoryClass('docker')).toBe('cat-infra');
		expect(categoryClass('visualization')).toBe('cat-viz');
		expect(categoryClass('unknown-tag')).toBe('cat-neutral');
	});

	it('exports navigation and social links', () => {
		expect(NAV_LINKS.map((l) => l.href)).toEqual(['/projects', '/blogs', '/cv']);
		expect(SOCIAL_LINKS.length).toBe(3);
	});
});
