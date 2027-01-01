import { describe, expect, it } from 'vitest';
import { parseProjectManifest, projectMediaUrl } from '#lib/types/project-manifest.js';

describe('ProjectManifestV1 parsing and media URLs', () => {
	it('parses a valid generic manifest with all section types', () => {
		const raw = {
			schemaVersion: 1,
			slug: 'sample-project',
			eyebrow: 'CASE STUDY',
			title: 'Widget Alpha',
			subtitle: 'Synthetic validation fixture.',
			status: 'Draft',
			tags: ['systems', 'benchmarks'],
			metrics: [{ label: 'THROUGHPUT', value: '42x', note: 'Baseline vs optimized' }],
			heroMedia: { file: 'media/hero.webp', alt: 'Hero diagram', caption: 'Overview' },
			sections: [
				{
					id: 'intro',
					kind: 'prose',
					title: 'Overview',
					paragraphs: ['First paragraph.', 'Second paragraph.'],
					note: { label: 'CAVEAT', text: 'Synthetic numbers.' },
					media: { file: 'media/side.png', alt: 'Side figure' }
				},
				{
					id: 'gallery',
					kind: 'gallery',
					title: 'Figures',
					items: [{ file: 'media/fig1.png', alt: 'Figure 1' }]
				},
				{
					id: 'walkthrough',
					kind: 'scrolly',
					title: 'Pipeline',
					ratio: '50-50',
					steps: [
						{
							id: 's1',
							title: 'Step 1',
							body: 'Ingest',
							media: { file: 'media/s1.png', alt: 'S1' }
						}
					]
				},
				{
					id: 'compare',
					kind: 'comparison',
					title: 'Before and After',
					before: { file: 'media/before.png', alt: 'Before', caption: 'v1' },
					after: { file: 'media/after.png', alt: 'After', caption: 'v2' }
				},
				{
					id: 'results',
					kind: 'table',
					title: 'Benchmarks',
					columns: ['Run', 'Score'],
					rows: [
						{ Run: 'baseline', Score: 1.2 },
						{ Run: 'candidate', Score: 4.8 }
					]
				},
				{
					id: 'lighting',
					kind: 'relighter',
					title: 'Normal Map Check',
					albedoFile: 'media/albedo.png',
					normalFile: 'media/normal.png',
					alt: 'Relighter preview'
				}
			]
		};

		const parsed = parseProjectManifest(raw, 'fallback-slug');
		expect(parsed).not.toBeNull();
		expect(parsed?.slug).toBe('sample-project');
		expect(parsed?.sections).toHaveLength(6);
		expect(parsed?.metrics?.[0].value).toBe('42x');
	});

	it('rejects invalid schema versions, missing titles, and unsafe media paths', () => {
		expect(parseProjectManifest({ schemaVersion: 2, title: 'Nope', sections: [] }, 'x')).toBeNull();
		expect(parseProjectManifest({ schemaVersion: 1, title: '  ', sections: [] }, 'x')).toBeNull();

		const parsed = parseProjectManifest(
			{
				schemaVersion: 1,
				slug: '../escape',
				title: 'Safe Fallback',
				heroMedia: { file: 'https://evil.example/a.png', alt: 'Bad' },
				sections: [
					{
						id: 'bad-gallery',
						kind: 'gallery',
						title: 'Bad Paths',
						items: [
							{ file: '../secret.png', alt: 'Traversal' },
							{ file: '/abs/path.png', alt: 'Absolute' }
						]
					}
				]
			},
			'safe-slug'
		);

		expect(parsed?.slug).toBe('safe-slug');
		expect(parsed?.heroMedia).toBeUndefined();
		expect(parsed?.sections).toHaveLength(0);
	});

	it('encodes project media URLs safely without traversal segments', () => {
		expect(projectMediaUrl('sample-project', 'media/fig 1.png')).toBe(
			'/api/media/project/sample-project/media/fig%201.png'
		);
		expect(projectMediaUrl('sample-project', 'a/../b/c.png')).toBe(
			'/api/media/project/sample-project/a/b/c.png'
		);
	});
});
