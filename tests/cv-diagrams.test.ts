import { describe, expect, it } from 'vitest';
import { COMPANY_DIAGRAMS, diagramFor } from '#lib/components/cv/diagrams.js';
import { EXPERIENCES } from '#lib/data/cv.js';

describe('cv diagrams', () => {
	it('provides an accessible SVG diagram for every work experience company', () => {
		for (const exp of EXPERIENCES) {
			const svg = diagramFor(exp.company);
			expect(svg, `Missing diagram for ${exp.company}`).not.toBeNull();
			expect(svg).toContain('viewBox="0 0 200 200"');
			expect(svg).toContain('<title>');
			expect(svg).toContain('<desc>');
		}
		expect(Object.keys(COMPANY_DIAGRAMS).length).toBe(5);
	});

	it('returns null for unknown companies', () => {
		expect(diagramFor('Unknown Corp')).toBeNull();
	});
});
