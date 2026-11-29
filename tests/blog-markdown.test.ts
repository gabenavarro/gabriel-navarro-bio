import { describe, expect, it } from 'vitest';
import {
	headingSlug,
	lintBlogBody,
	renderBlogMarkdown,
	validateRenderedHtml
} from '#lib/server/blog-markdown.js';
import { getAllPosts } from '#lib/server/blogs.js';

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

	it('renders Shiki code blocks and KaTeX display math cleanly', async () => {
		const md = `# Intro\n\n$$\nx' = \\frac{x - \\mu}{\\sigma}\n$$\n\n\`\`\`python\nprint("hello")\n\`\`\`\n`;
		const html = await renderBlogMarkdown(md);
		expect(html).toContain('<h1 id="intro">Intro</h1>');
		expect(html).toContain('class="katex-display"');
		expect(html).toContain('class="code-block"');
		expect(html).toContain('class="code-copy-btn"');
		expect(html).toContain('shiki');
	});

	it('renders all 16 active real blog posts with zero SVG validation issues', async () => {
		const posts = await getAllPosts({ includeDisabled: false });
		expect(posts.length).toBe(16);

		for (const post of posts) {
			expect(post.bodyHtml.length).toBeGreaterThan(100);
			const issues = validateRenderedHtml(post.bodyHtml);
			expect(issues, `Validation issues in ${post.filename}`).toEqual([]);
		}

		const dino = posts.find((p) => p.filename === '0024-dino-vits.md');
		expect(dino?.bodyHtml).toContain('class="critical-read"');
		expect(dino?.bodyHtml).toContain('id="results-noisy-reference-at-inference"');
	});
});
