import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	EXPERIENCES,
	PATENTS,
	PUBLICATIONS,
	resolveEntryUrl,
	type CvStatus
} from '#lib/data/cv.js';
import { HERO_CONTENT } from '#lib/data/site.js';

const STATIC_DIR = path.resolve(process.cwd(), 'static');
const VALID_STATUSES: ReadonlySet<CvStatus> = new Set([
	'Published',
	'Preprint',
	'Submitted',
	'Granted',
	'Pending'
]);

function staticAssetExists(urlPath: string): boolean {
	return existsSync(path.join(STATIC_DIR, urlPath.replace(/^\/+/, '')));
}

describe('cv & hero data', () => {
	it('bundles the hero centerpiece image inside static/', () => {
		expect(HERO_CONTENT.imageUrl).toBe('/images/hero/hero-centerpiece.webp');
		expect(staticAssetExists(HERO_CONTENT.imageUrl)).toBe(true);
		expect(HERO_CONTENT.imageAlt.length).toBeGreaterThan(10);
	});

	it('provides valid work experiences with existing local WebP photography', () => {
		const seenCompanies = new Set<string>();
		expect(EXPERIENCES.length).toBe(5);

		for (const exp of EXPERIENCES) {
			expect(exp.company.trim().length).toBeGreaterThan(0);
			expect(seenCompanies.has(exp.company)).toBe(false);
			seenCompanies.add(exp.company);

			expect(exp.title.trim().length).toBeGreaterThan(0);
			expect(exp.period.trim().length).toBeGreaterThan(0);
			expect(exp.image).toMatch(/^\/images\/cv\/.+\.webp$/);
			expect(staticAssetExists(exp.image)).toBe(true);
			expect(exp.imageAlt.trim().length).toBeGreaterThan(10);
			expect(exp.bullets.length).toBeGreaterThan(0);
		}

		expect(EXPERIENCES[0]).toMatchObject({
			company: 'Triplebar',
			title: 'Head of Bioinformatics and Machine Learning',
			period: 'January 2024 — Present'
		});
	});

	it('includes confirmed and pending Brightseed patents with valid optional fields', () => {
		const ids = new Set<string>();
		for (const patent of PATENTS) {
			const key = patent.patentNumber ?? patent.title;
			expect(ids.has(key)).toBe(false);
			ids.add(key);

			expect(patent.title.trim().length).toBeGreaterThan(0);
			expect(patent.authors.trim().length).toBeGreaterThan(0);
			expect(patent.year).toMatch(/^\d{4}$/);
			if (patent.status) {
				expect(VALID_STATUSES.has(patent.status)).toBe(true);
			}
			if (patent.url) {
				expect(patent.url).toMatch(/^https:\/\//);
			}
		}

		const numbers = PATENTS.map((p) => p.patentNumber);
		expect(numbers).toContain('US11647776B2');
		expect(numbers).toContain('US App. 18/316,662');
		expect(numbers).toContain('WO2021096813A1');
	});

	it('has clean publication records with verified DOIs and external resolution', () => {
		const seenDois = new Set<string>();
		expect(PUBLICATIONS.length).toBe(16);

		for (const pub of PUBLICATIONS) {
			expect(pub.title.trim().length).toBeGreaterThan(0);
			expect(pub.authors.trim().length).toBeGreaterThan(0);
			expect(pub.info.trim().length).toBeGreaterThan(0);
			expect(pub.info.toLowerCase()).not.toContain('(or similar)');
			expect(pub.doi).toMatch(/^10\.\d{4,9}\/\S+$/);
			expect(seenDois.has(pub.doi!)).toBe(false);
			seenDois.add(pub.doi!);
			expect(resolveEntryUrl(pub)).toBe(`https://doi.org/${pub.doi}`);
			if (pub.status) {
				expect(VALID_STATUSES.has(pub.status)).toBe(true);
			}
		}

		expect(PUBLICATIONS[0]).toMatchObject({
			info: 'Molecular Neurodegeneration, 2026',
			doi: '10.1186/s13024-026-00928-2',
			status: 'Published'
		});
	});

	it('resolves canonical external links from url or doi', () => {
		expect(resolveEntryUrl({ url: 'https://example.org/paper', doi: '10.1000/test' })).toBe(
			'https://example.org/paper'
		);
		expect(resolveEntryUrl({ doi: '10.1186/s13024-026-00928-2' })).toBe(
			'https://doi.org/10.1186/s13024-026-00928-2'
		);
		expect(resolveEntryUrl({})).toBeUndefined();
	});

	it('holds unreleased consulting details off the public site data', () => {
		const serialized = JSON.stringify({ HERO_CONTENT, EXPERIENCES, PATENTS, PUBLICATIONS });
		expect(serialized.toLowerCase()).not.toContain('engrambio');
	});
});
