import { describe, expect, it } from 'vitest';
import {
	estimateReadingTime,
	headingSlug,
	lintBlogBody,
	renderBlogDocument,
	renderBlogMarkdown,
	stripInlineToc,
	validateRenderedHtml
} from '#lib/server/blog-markdown.js';
import { getAdjacentPosts, getAllPosts } from '#lib/server/blogs.js';

describe('blog-markdown', () => {
	it('replaces named entities, collapses multiline svg tags, and strips blank lines inside svg', () => {
		const input = `<svg
  viewBox="0 0 100 100"
  role="img">
  <title>Test &mdash; diagram</title>

  <text x="10" y="20">A &amp; B &rarr; C</text>
</svg>

Outside prose &mdash; stays untouched.`;

		const { body: fixed, fixes } = lintBlogBody(input);
		expect(fixes.map((f) => f.kind)).toEqual([
			'named-entity',
			'multi-line-svg-open',
			'blank-line-in-svg'
		]);
		expect(fixed).toContain('<svg viewBox="0 0 100 100" role="img">');
		expect(fixed).toContain('Test — diagram');
		expect(fixed).toContain('A &amp; B → C');
		expect(fixed).not.toContain('<title>Test — diagram</title>\n\n');

		// Idempotent on second run
		const second = lintBlogBody(fixed);
		expect(second.body).toBe(fixed);
		expect(second.fixes).toEqual([]);
	});

	it('does not mangle fenced code blocks containing SVG examples', () => {
		const input =
			'```html\n<svg\n  viewBox="0 0 10 10">\n\n  <title>A &mdash; B</title>\n</svg>\n```\n';
		const { body, fixes } = lintBlogBody(input);
		expect(body).toBe(input);
		expect(fixes).toEqual([]);
	});

	it('validateRenderedHtml detects all four SVG failure classes', () => {
		const bad = `<p><svg viewBox="0 0 10 10"></svg></p><svg viewBox="0 0 10 10"><rect /></svg><svg>`;
		const issues = validateRenderedHtml(bad);
		const kinds = issues.map((i) => i.kind);
		expect(kinds).toContain('p-wraps-svg');
		expect(kinds).toContain('svg-tag-mismatch');
		expect(kinds).toContain('svg-missing-title');
		expect(kinds).toContain('svg-missing-role');
	});

	it('generates GitHub-style heading slugs matching TOC links', () => {
		expect(headingSlug('2.1 Overview')).toBe('21-overview');
		expect(headingSlug('Results — Noisy Reference at Inference')).toBe(
			'results-noisy-reference-at-inference'
		);
		expect(headingSlug('Key Takeaways (Summary)')).toBe('key-takeaways-summary');
	});

	it('strips inline Table of Contents block when section headings exist', () => {
		const md = `# Title

## Table of Contents

- [Abstract](#abstract)
- [Results](#results)

---

## Abstract

Hello world.

## Results

Done.`;
		const stripped = stripInlineToc(md);
		expect(stripped).not.toContain('## Table of Contents');
		expect(stripped).toContain('## Abstract');
		expect(stripped).toContain('## Results');
	});

	it('estimates reading time ignoring inline SVG markup', () => {
		const fakeSvg = `<svg viewBox="0 0 100 100">${'<rect x="1" y="1" width="10" height="10"/>'.repeat(500)}</svg>`;
		const prose = Array.from({ length: 440 }, () => 'word').join(' ');
		expect(estimateReadingTime(`${prose}\n\n${fakeSvg}`)).toBe(2);
	});

	it('renders Shiki code blocks, KaTeX display math, and extracts TOC cleanly', async () => {
		const md = `# Intro\n\n## Table of Contents\n\n- [Math](#math)\n- [Code](#code)\n\n## Math\n\n$$\nx' = \\frac{x - \\mu}{\\sigma}\n$$\n\n## Code\n\n\`\`\`python\nprint("hello")\n\`\`\`\n`;
		const doc = await renderBlogDocument(md);
		expect(doc.html).toContain('<h1 id="intro">Intro</h1>');
		expect(doc.html).not.toContain('id="table-of-contents"');
		expect(doc.html).toContain('class="katex-display"');
		expect(doc.html).toContain('class="code-block"');
		expect(doc.html).toContain('class="code-copy-btn"');
		expect(doc.html).toContain('shiki');
		expect(doc.html).toContain('--shiki-light');
		expect(doc.html).toContain('--shiki-dark');
		expect(doc.toc).toEqual([
			{ id: 'math', text: 'Math', depth: 2 },
			{ id: 'code', text: 'Code', depth: 2 }
		]);
		expect(doc.hasMath).toBe(true);
		expect(await renderBlogMarkdown(md)).toBe(doc.html);
	});

	it('transforms :::scrolly directives into progressive data-scrolly steps', async () => {
		const md = `:::scrolly\nFirst step copy.\n---\nSecond step copy.\n:::\n`;
		const doc = await renderBlogDocument(md);
		expect(doc.html).toContain('data-scrolly');
		expect(doc.html).toContain('data-scrolly-step');
		expect(doc.html).toContain('First step copy.');
		expect(doc.html).toContain('Second step copy.');
	});

	it('renders all 19 active real blog posts with zero SVG validation issues, accurate reading time, and floating TOC', async () => {
		const posts = await getAllPosts({ includeDisabled: false });
		expect(posts.length).toBe(19);

		for (const post of posts) {
			expect(post.bodyHtml.length).toBeGreaterThan(100);
			expect(post.readingTimeMinutes).toBeGreaterThanOrEqual(1);
			expect(post.readingTimeMinutes).toBeLessThan(35);
			const issues = validateRenderedHtml(post.bodyHtml);
			expect(issues, `Validation issues in ${post.filename}`).toEqual([]);

			expect(post.bodyHtml, `Duplicate <h1> in ${post.filename}`).not.toContain('<h1');
			expect(post.bodyHtml, `AI stamp in ${post.filename}`).not.toContain('Generated on');
			expect(post.bodyHtml, `ChatGPT citation leak in ${post.filename}`).not.toContain(
				'contentReference'
			);
			expect(post.bodyHtml, `PDF mojibake in ${post.filename}`).not.toContain('BondarenkoĀ');
			if (post.filename === '0013-mambassm.md') {
				expect(post.hasMath).toBe(true);
			} else {
				expect(post.hasMath).toBe(false);
			}
			const imgTags = post.bodyHtml.match(/<img\b[^>]*>/gi) ?? [];
			for (const imgTag of imgTags) {
				expect(imgTag, `Missing alt on <img> in ${post.filename}: ${imgTag}`).toMatch(/\balt\s*=/i);
			}
			const svgTags = post.bodyHtml.match(/<svg\b[^>]*>/gi) ?? [];
			for (const svgTag of svgTags) {
				expect(svgTag, `Missing iso-svg class in ${post.filename}: ${svgTag}`).toMatch(
					/\bclass="[^"]*\biso-svg\b/
				);
			}
			const svgBlocks = post.bodyHtml.match(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi) ?? [];
			for (const block of svgBlocks) {
				expect(block, `Legacy rainbow hex in SVG of ${post.filename}`).not.toMatch(
					/#(?:3b82f6|22c55e|dc2626|ef4444|a855f7|eab308|f0fdf4|fef2f2|eff6ff|faf5ff|64748b|1e293b)\b/i
				);
			}
			const codeBlocks =
				post.body.match(
					/```(?!(?:python|py|bash|sh|yaml|json|toml|sql|dockerfile|typescript|ts|javascript|js)\b)[^\n]*\n[\s\S]*?```/gi
				) ?? [];
			for (const cb of codeBlocks) {
				expect(cb, `Legacy ASCII box diagram in ${post.filename}`).not.toMatch(/[┌┐└┘├┤┬┴┼╔╗╚╝]/);
			}
		}

		const dino = posts.find((p) => p.filename === '0024-dino-vits.md');
		expect(dino?.bodyHtml).toContain('class="critical-read"');
		expect(dino?.bodyHtml).toContain('id="results-noisy-reference-at-inference"');
		expect(dino?.bodyHtml).not.toContain('id="table-of-contents"');
		expect(dino?.toc.some((t) => t.id === 'abstract')).toBe(true);
		expect(dino?.toc.some((t) => t.text === 'Table of Contents')).toBe(false);

		const adj = await getAdjacentPosts(posts[0].id);
		expect(adj.next).toBeNull();
		expect(adj.prev?.id).toBe(posts[1].id);
	});
});
