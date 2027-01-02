import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseBlogMarkdown, slugifyTitle } from '#lib/server/blog-frontmatter.js';
import { getAllPosts, getFeaturedPost, getRelatedPosts } from '#lib/server/blogs.js';
import {
	KNOWN_POST_IDS,
	POST_ID_TO_SLUG,
	getCanonicalSlugForPostId,
	isKnownPostId
} from '#lib/server/post-ids.js';

describe('blog-frontmatter', () => {
	it('parses legacy @{...} frontmatter format for backward compatibility', () => {
		const raw = `@{id = "abc-123"
  title = "Test Post"
  date = "2025-04-26T00:00:00Z"
  tags = ["bioinformatics", "genomics"]
  views = 0
  likes = 0
  image = "https://example.com/img.svg"
  description = "A sample description"
  type = "note"
  disabled = false
}
# Heading

Body content here.
`;
		const parsed = parseBlogMarkdown(raw, 'sample.md');
		expect(parsed.format).toBe('legacy');
		expect(parsed.meta.id).toBe('abc-123');
		expect(parsed.meta.title).toBe('Test Post');
		expect(parsed.meta.tags).toEqual(['bioinformatics', 'genomics']);
		expect(parsed.meta.draft).toBe(false);
		expect(parsed.meta.disabled).toBe(false);
		expect(parsed.meta.category).toBe('guide');
		expect(parsed.body).toContain('# Heading');
	});

	it('parses standard YAML --- frontmatter with draft, featured, and category', () => {
		const raw = `---
id: yaml-456
title: YAML Post
date: 2026-01-10T00:00:00Z
category: paper-note
featured: true
draft: true
tags:
  - ml
  - genomics
description: YAML frontmatter post
image: https://example.com/yaml.svg
type: article
---
# YAML Heading

Some body text.
`;
		const parsed = parseBlogMarkdown(raw, 'yaml.md');
		expect(parsed.format).toBe('yaml');
		expect(parsed.meta.id).toBe('yaml-456');
		expect(parsed.meta.type).toBe('article');
		expect(parsed.meta.category).toBe('paper-note');
		expect(parsed.meta.featured).toBe(true);
		expect(parsed.meta.draft).toBe(true);
		expect(parsed.meta.disabled).toBe(true);
		expect(parsed.meta.tags).toEqual(['ml', 'genomics']);
	});

	it('parses optional layout field for editorial posts', () => {
		const raw = `---
id: ed-1
title: Editorial Post
date: 2026-02-01T00:00:00Z
layout: editorial
tags: [essay]
description: Editorial layout test
image: https://example.com/ed.svg
type: article
---

Body content.
`;
		const parsed = parseBlogMarkdown(raw, 'editorial.md');
		expect(parsed.meta.layout).toBe('editorial');
	});

	it('throws on missing required fields, invalid category, or empty body', () => {
		expect(() => parseBlogMarkdown('no frontmatter', 'bad.md')).toThrow();
		expect(() =>
			parseBlogMarkdown(
				`---\nid: "1"\ntitle: "T"\ndate: "2025-01-01T00:00:00Z"\ncategory: invalid-cat\ntags: [a]\ndescription: d\nimage: https://example.com/a.svg\n---\n\nBody\n`,
				'bad-cat.md'
			)
		).toThrow(/Invalid category/);
		expect(() =>
			parseBlogMarkdown(
				`---\nid: "1"\ntitle: "T"\ndate: "2025-01-01T00:00:00Z"\ntags: [a]\ndescription: d\nimage: https://example.com/a.svg\n---\n   \n`,
				'empty.md'
			)
		).toThrow(/non-empty/);
	});

	it('verifies all 27 real files in assets/blogs/*.md use clean YAML frontmatter', async () => {
		const dir = path.resolve(process.cwd(), 'assets/blogs');
		const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.md')).sort();
		expect(files.length).toBe(27);

		let published = 0;
		let drafts = 0;
		for (const file of files) {
			const text = await fs.readFile(path.join(dir, file), 'utf-8');
			const parsed = parseBlogMarkdown(text, file);
			expect(parsed.format, `${file} should use YAML frontmatter`).toBe('yaml');
			expect(parsed.meta.id.length).toBeGreaterThan(0);
			expect(parsed.meta.title.length).toBeGreaterThan(0);
			if (parsed.meta.draft) drafts += 1;
			else published += 1;
		}
		expect(published).toBe(19);
		expect(drafts).toBe(8);
	});

	it('computes unique live slugs including flagship Wave 4 essays', async () => {
		expect(slugifyTitle('Speeding Up FASTQ Preprocessing with FastP')).toBe(
			'speeding-up-fastq-preprocessing-with-fastp'
		);
		expect(
			slugifyTitle('DINO-VITS: A Self-Supervised Sidecar for Noise-Robust Zero-Shot Voice Cloning')
		).toBe('dino-vits-a-self-supervised-sidecar-for-noise-robust-zero-shot-voice-cloning');

		const active = await getAllPosts({ includeDisabled: false });
		expect(active.length).toBe(19);

		const slugs = active.map((p) => p.slug);
		expect(new Set(slugs).size).toBe(slugs.length);
		expect(slugs).toContain(
			'building-mnemos-air-gapped-literature-intelligence-on-local-qwen3-6-memgraph-and-fsrs-6'
		);
		expect(slugs).toContain(
			'from-72-hours-to-2-production-gpu-genomics-with-nvidia-parabricks-and-vertex-ai'
		);
		expect(slugs).toContain('training-a-2b-fungal-genome-lm-and-closing-the-wet-lab-antibody-loop');
		expect(slugs).toContain(
			'breaking-free-from-context-limits-recursive-language-models-explained'
		);
		expect(slugs).toContain(
			'understanding-engram-a-new-memory-primitive-for-large-language-models'
		);
		expect(slugs).not.toContain(
			'breaking-free-from-context-limits-recursive-language-models-explained-2'
		);

		const featured = await getFeaturedPost();
		expect(featured?.featured).toBe(true);
		expect(featured?.slug).toBe(
			'building-mnemos-air-gapped-literature-intelligence-on-local-qwen3-6-memgraph-and-fsrs-6'
		);

		const flagshipSlugs = new Set([
			'building-mnemos-air-gapped-literature-intelligence-on-local-qwen3-6-memgraph-and-fsrs-6',
			'from-72-hours-to-2-production-gpu-genomics-with-nvidia-parabricks-and-vertex-ai',
			'training-a-2b-fungal-genome-lm-and-closing-the-wet-lab-antibody-loop'
		]);
		for (const post of active) {
			if (flagshipSlugs.has(post.slug)) {
				expect(post.body).not.toContain('—');
				expect(post.body.toLowerCase()).not.toContain('engrambio');
			}
		}

		const staticDir = path.resolve(process.cwd(), 'static');
		const aspectCounts = new Set<string>();
		for (const post of active) {
			expect(post.image).toBe(`/images/blogs/${post.slug}.webp`);
			expect(existsSync(path.join(staticDir, post.image.replace(/^\/+/, '')))).toBe(true);
			expect(post.coverAspect).toMatch(/^(portrait|square|landscape|wide)$/);
			expect(post.coverCaption, `missing coverCaption in ${post.filename}`).toBeTruthy();
			expect(post.coverCaption, `em-dash in coverCaption of ${post.filename}`).not.toContain('—');
			expect(post.body, `legacy top thumb.svg in ${post.filename}`).not.toMatch(
				/<img[^>]+(-thumb\.svg|engram-deepseek-cover\.svg|cover_art_0020\.svg|zhang-kraska-khattab-rlm\.svg)[^>]*>/i
			);
			aspectCounts.add(post.coverAspect ?? '');
			expect(post.description).not.toContain('—');
		}
		expect(aspectCounts).toEqual(new Set(['portrait', 'square', 'landscape', 'wide']));

		const skillDir = path.resolve(process.cwd(), '.agents/skills/scientific-isomorphic-art');
		for (const rel of [
			'SKILL.md',
			'references/prompt-templates.md',
			'scripts/render_pdb.py',
			'scripts/render_plot_base.py',
			'scripts/encode_plates.py'
		]) {
			expect(existsSync(path.join(skillDir, rel)), `missing skill file ${rel}`).toBe(true);
		}
		const diagSkillDir = path.resolve(process.cwd(), '.agents/skills/scientific-diagram-style');
		for (const rel of ['SKILL.md', 'scripts/restyle_svg.py', 'scripts/build_svg_chart.py']) {
			expect(existsSync(path.join(diagSkillDir, rel)), `missing diagram skill file ${rel}`).toBe(
				true
			);
		}

		const related = await getRelatedPosts(active[0].id, 3);
		expect(related.length).toBe(3);
		expect(related.every((p) => p.id !== active[0].id)).toBe(true);

		expect([...KNOWN_POST_IDS].sort()).toEqual(active.map((p) => p.id.toLowerCase()).sort());
		expect(POST_ID_TO_SLUG).toEqual(
			Object.fromEntries(active.map((p) => [p.id.toLowerCase(), p.slug]))
		);
		expect(getCanonicalSlugForPostId('11111111-1111-1111-1111-111111111111')).toBeUndefined();
		expect(isKnownPostId('11111111-1111-1111-1111-111111111111')).toBe(false);
	});
});
