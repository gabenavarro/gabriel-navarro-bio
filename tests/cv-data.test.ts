import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	ADVISORY_ENGAGEMENT,
	CV_EXECUTIVE_PROFILE,
	EDUCATION,
	EXPERIENCES,
	PATENTS,
	PUBLICATIONS,
	SKILLS,
	resolveEntryUrl,
	type CvStatus
} from '#lib/data/cv.js';
import { GOOGLE_SCHOLAR_URL, HERO_CONTENT, SITE_DESCRIPTION } from '#lib/data/site.js';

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
			period: 'January 2024 – Present'
		});
		expect(EXPERIENCES[0].bullets[0]).toContain('team of 3 bioinformaticians and data scientists');
		expect(EXPERIENCES.every((e) => Boolean(e.scope?.trim()))).toBe(true);
		expect(EDUCATION.every((e) => Boolean(e.advisor?.trim() && e.focus?.trim()))).toBe(true);
		expect(SKILLS.length).toBe(4);
		expect(SKILLS[0].category).toBe('Leadership & Biotech R&D Strategy');
		expect(CV_EXECUTIVE_PROFILE.metrics.length).toBe(4);
		expect(CV_EXECUTIVE_PROFILE.metrics.find((m) => m.label === 'Citations')?.href).toBe(
			GOOGLE_SCHOLAR_URL
		);
		expect(ADVISORY_ENGAGEMENT.areas.length).toBe(4);

		const nonBlogCopy = JSON.stringify({
			SITE_DESCRIPTION,
			HERO_CONTENT,
			CV_EXECUTIVE_PROFILE,
			ADVISORY_ENGAGEMENT,
			EXPERIENCES,
			EDUCATION,
			SKILLS
		});
		expect(nonBlogCopy).not.toContain('—');
	});

	it('provides 3 granted US patents with assignees, related filings, and valid links', () => {
		const ids = new Set<string>();
		expect(PATENTS.length).toBe(3);
		for (const patent of PATENTS) {
			const key = patent.patentNumber ?? patent.title;
			expect(ids.has(key)).toBe(false);
			ids.add(key);

			expect(patent.title.trim().length).toBeGreaterThan(0);
			expect(patent.authors.trim().length).toBeGreaterThan(0);
			expect(patent.assignee?.trim().length).toBeGreaterThan(0);
			expect(patent.status).toBe('Granted');
			expect(patent.year).toMatch(/^\d{4}$/);
			if (patent.url) {
				expect(patent.url).toMatch(/^https:\/\//);
			}
		}

		const numbers = PATENTS.map((p) => p.patentNumber);
		expect(numbers).toEqual(['US11647776B2', 'US9290474B2', 'US8946455B2']);
		expect(numbers).not.toContain('US20140236030A1');

		const relatedNumbers = PATENTS[0].relatedFilings?.map((f) => f.number) ?? [];
		expect(relatedNumbers).toContain('US App. 18/316,662');
		expect(relatedNumbers).toContain('WO2021096813A1');
	});

	it('has verified publication records separated into articles and abstracts', () => {
		const seenDois = new Set<string>();
		expect(PUBLICATIONS.length).toBe(16);

		const articles = PUBLICATIONS.filter((p) => (p.kind ?? 'article') === 'article');
		const abstracts = PUBLICATIONS.filter((p) => p.kind === 'abstract');
		expect(articles.length).toBe(13);
		expect(abstracts.length).toBe(3);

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
			info: 'Molecular Neurodegeneration, 21(1), 2026',
			doi: '10.1186/s13024-026-00928-2',
			status: 'Published',
			kind: 'article'
		});
		expect(PUBLICATIONS[0].authors).toMatch(/Tracy, T\. E\.$/);

		const salinipostins = PUBLICATIONS.find((p) => p.doi === '10.1021/jo5024409');
		expect(salinipostins?.authors).toMatch(/^Schulze, C\. J\.‡, Navarro, G\.‡/);
		expect(salinipostins?.coFirst).toBe(true);

		const abyssomicin = PUBLICATIONS.find((p) => p.doi === '10.1021/ol503349y');
		expect(abyssomicin?.authors).toMatch(/^León, B\.‡, Navarro, G\.‡/);
		expect(abyssomicin?.authors).toMatch(/Linington, R\. G\.$/);
		expect(abyssomicin?.coFirst).toBe(true);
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
