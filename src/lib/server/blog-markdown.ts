import type { TocEntry } from '#lib/server/blog-frontmatter.js';
import katex from 'katex';
import { Marked, type Renderer, type Tokens } from 'marked';
import { createHighlighterCore, type HighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import bashLang from 'shiki/langs/bash.mjs';
import cssLang from 'shiki/langs/css.mjs';
import diffLang from 'shiki/langs/diff.mjs';
import dockerfileLang from 'shiki/langs/dockerfile.mjs';
import htmlLang from 'shiki/langs/html.mjs';
import javascriptLang from 'shiki/langs/javascript.mjs';
import jsonLang from 'shiki/langs/json.mjs';
import markdownLang from 'shiki/langs/markdown.mjs';
import pythonLang from 'shiki/langs/python.mjs';
import sqlLang from 'shiki/langs/sql.mjs';
import tomlLang from 'shiki/langs/toml.mjs';
import typescriptLang from 'shiki/langs/typescript.mjs';
import yamlLang from 'shiki/langs/yaml.mjs';
import githubLightHighContrast from 'shiki/themes/github-light-high-contrast.mjs';
import vitesseDark from 'shiki/themes/vitesse-dark.mjs';

export interface LintFix {
	kind: 'named-entity' | 'multi-line-svg-open' | 'blank-line-in-svg';
	count: number;
	detail: string;
}

export interface ValidationIssue {
	kind: 'p-wraps-svg' | 'svg-tag-mismatch' | 'svg-missing-title' | 'svg-missing-role';
	line: number | null;
	snippet: string;
}

const ENTITY_MAP: Record<string, string> = {
	mdash: '—',
	ndash: '–',
	middot: '·',
	bull: '•',
	times: '×',
	divide: '÷',
	plusmn: '±',
	minus: '−',
	rarr: '→',
	larr: '←',
	uarr: '↑',
	darr: '↓',
	harr: '↔',
	hellip: '…',
	asymp: '≈',
	ne: '≠',
	ge: '≥',
	le: '≤',
	deg: '°',
	radic: '√',
	infin: '∞',
	alpha: 'α',
	beta: 'β',
	gamma: 'γ',
	delta: 'δ',
	epsilon: 'ε',
	theta: 'θ',
	lambda: 'λ',
	mu: 'μ',
	pi: 'π',
	sigma: 'σ',
	phi: 'φ',
	omega: 'ω',
	Sigma: 'Σ',
	Delta: 'Δ',
	Omega: 'Ω',
	sum: '∑',
	prod: '∏',
	nbsp: ' ',
	copy: '©',
	reg: '®',
	trade: '™'
};

const XML_SAFE_ENTITIES = new Set(['amp', 'lt', 'gt', 'apos', 'quot']);
const ENTITY_PATTERN = /&([a-zA-Z][a-zA-Z0-9]*);/g;
const SVG_OPEN_PATTERN = /<svg\b([^>]*)>/g;
const SVG_BLOCK_PATTERN = /<svg\b[^>]*>[\s\S]*?<\/svg>/g;
const FENCED_CODE_PATTERN = /(^|\n)([ \t]*```[^\n]*\n[\s\S]*?\n[ \t]*```)(?=\n|$)/g;

function stashFencedCode(body: string): { text: string; stash: string[] } {
	const stash: string[] = [];
	const text = body.replace(FENCED_CODE_PATTERN, (_m, prefix: string, block: string) => {
		const idx = stash.length;
		stash.push(block);
		return `${prefix}__BLOG_LINT_STASH_${idx}__`;
	});
	return { text, stash };
}

function restoreFencedCode(body: string, stash: string[]): string {
	let out = body;
	for (let i = 0; i < stash.length; i++) {
		out = out.replace(`__BLOG_LINT_STASH_${i}__`, () => stash[i]);
	}
	return out;
}

/**
 * Auto-fix known CommonMark HTML-block / SVG parsing foot-guns idempotently.
 */
export function lintBlogBody(body: string): { body: string; fixes: LintFix[] } {
	const { text: stashed, stash } = stashFencedCode(body);
	let current = stashed;
	const fixes: LintFix[] = [];

	// 1. Replace non-XML HTML named entities inside <svg> blocks (or prose)
	let entityCount = 0;
	current = current.replace(ENTITY_PATTERN, (full, name: string) => {
		if (XML_SAFE_ENTITIES.has(name)) return full;
		if (name in ENTITY_MAP) {
			entityCount += 1;
			return ENTITY_MAP[name];
		}
		return full;
	});
	if (entityCount > 0) {
		fixes.push({
			kind: 'named-entity',
			count: entityCount,
			detail: `replaced ${entityCount} HTML named entit${entityCount === 1 ? 'y' : 'ies'} with Unicode literals`
		});
	}

	// 2. Collapse multi-line <svg ...> opening tags onto a single line
	let collapseCount = 0;
	current = current.replace(SVG_OPEN_PATTERN, (full, inner: string) => {
		if (!inner.includes('\n')) return full;
		collapseCount += 1;
		const collapsed = inner.replace(/\s+/g, ' ').trim();
		return collapsed ? `<svg ${collapsed}>` : '<svg>';
	});
	if (collapseCount > 0) {
		fixes.push({
			kind: 'multi-line-svg-open',
			count: collapseCount,
			detail: `collapsed ${collapseCount} multi-line <svg ...> opening tag(s) to single line`
		});
	}

	// 3. Strip blank lines inside top-level <svg>...</svg> blocks
	let blankLinesStripped = 0;
	current = current.replace(SVG_BLOCK_PATTERN, (block) => {
		const kept: string[] = [];
		for (const line of block.split('\n')) {
			if (line.trim() === '') {
				blankLinesStripped += 1;
				continue;
			}
			kept.push(line);
		}
		return kept.join('\n');
	});
	if (blankLinesStripped > 0) {
		fixes.push({
			kind: 'blank-line-in-svg',
			count: blankLinesStripped,
			detail: `stripped ${blankLinesStripped} blank line(s) inside <svg>...</svg> blocks`
		});
	}

	return {
		body: restoreFencedCode(current, stash),
		fixes
	};
}

function escapeHtml(str: string): string {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

/**
 * GitHub-style heading slug for TOC anchor compatibility.
 */
export function headingSlug(text: string): string {
	return text
		.toLowerCase()
		.replace(/<[^>]+>/g, '')
		.replace(/[^\w\s-]/g, '')
		.trim()
		.replace(/[\s-]+/g, '-');
}

const LANG_ALIASES: Record<string, string> = {
	docker: 'dockerfile',
	sh: 'bash',
	shell: 'bash',
	zsh: 'bash',
	yml: 'yaml',
	py: 'python',
	ts: 'typescript',
	js: 'javascript'
};

const PRELOADED_LANG_MODULES = [
	bashLang,
	cssLang,
	diffLang,
	dockerfileLang,
	htmlLang,
	javascriptLang,
	jsonLang,
	markdownLang,
	pythonLang,
	sqlLang,
	tomlLang,
	typescriptLang,
	yamlLang
];

let highlighterPromise: Promise<HighlighterCore> | null = null;

async function getHighlighter(): Promise<HighlighterCore> {
	if (!highlighterPromise) {
		highlighterPromise = createHighlighterCore({
			themes: [githubLightHighContrast, vitesseDark],
			langs: PRELOADED_LANG_MODULES,
			engine: createJavaScriptRegexEngine()
		});
	}
	return highlighterPromise;
}

const INLINE_CODE_PATTERN = /`[^`\n]+`/g;
const INLINE_MATH_PATTERN = /(?<![\\$\w])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g;

function looksLikeCurrency(expr: string): boolean {
	const trimmed = expr.trim();
	// Reject obvious currency / prose spans like "18 + 100 samples beats " or "0.50 = ~"
	if (/\*\*|__|\sbeats\s|\svs\.?\s|=\s*~/i.test(trimmed)) return true;
	if (/^\d/.test(trimmed) && !/\\[a-zA-Z]+|[_^{}]/.test(trimmed)) return true;
	const wordRuns = trimmed.match(/\b[a-zA-Z]{3,}\b/g) ?? [];
	const hasLatex = /\\[a-zA-Z]+|[_^{}=]/.test(trimmed);
	if (wordRuns.length >= 2 && !hasLatex) return true;
	return false;
}

function renderDisplayMathOutsideFences(markdown: string): { markdown: string; hasMath: boolean } {
	const { text: stashed, stash } = stashFencedCode(markdown);
	let hasMath = false;
	const withDisplay = stashed.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => {
		hasMath = true;
		try {
			return `<div class="math-display my-6 overflow-x-auto">${katex.renderToString(expr.trim(), {
				displayMode: true,
				throwOnError: false
			})}</div>`;
		} catch {
			return `<pre><code>${escapeHtml(expr.trim())}</code></pre>`;
		}
	});

	// Protect inline code spans and SVG blocks before inline $...$ parsing.
	const protectedTokens: string[] = [];
	const protect = (src: string, pattern: RegExp) =>
		src.replace(pattern, (match) => {
			const idx = protectedTokens.length;
			protectedTokens.push(match);
			return `__BLOG_INLINE_PROTECT_${idx}__`;
		});

	let safe = protect(withDisplay, SVG_BLOCK_PATTERN);
	safe = protect(safe, INLINE_CODE_PATTERN);

	const withInline = safe.replace(INLINE_MATH_PATTERN, (full, expr: string) => {
		if (looksLikeCurrency(expr)) return full;
		hasMath = true;
		try {
			return katex.renderToString(expr.trim(), {
				displayMode: false,
				throwOnError: false
			});
		} catch {
			return full;
		}
	});

	let restored = withInline;
	for (let i = protectedTokens.length - 1; i >= 0; i--) {
		restored = restored.replace(`__BLOG_INLINE_PROTECT_${i}__`, () => protectedTokens[i]);
	}

	return {
		markdown: restoreFencedCode(restored, stash),
		hasMath
	};
}

/**
 * Estimate prose reading time in minutes (220 WPM), stripping SVG, style,
 * HTML tags, and markdown URLs so diagram-heavy posts yield accurate times.
 */
export function estimateReadingTime(markdownBody: string): number {
	const cleaned = markdownBody
		.replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' ')
		.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/```[\s\S]*?```/g, ' ')
		.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
		.replace(/[#>*_`|~-]/g, ' ');
	const words = cleaned.trim().split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.ceil(words / 220));
}

/**
 * Remove a duplicate top-level `# Title` (and optional duplicate byline/date)
 * when rendered inside a page template that already supplies the article `<h1>`.
 */
export function stripLeadingH1(markdownBody: string): string {
	const coverMatch = markdownBody.match(/^\s*(<p\b[^>]*>\s*<img\b[^>]*>\s*<\/p>\s*\n+)/i);
	const prefix = coverMatch ? coverMatch[1] : '';
	const rest = (coverMatch ? markdownBody.slice(coverMatch[0].length) : markdownBody).trimStart();

	const headerPattern =
		/^#[ \t]+[^\n]+\r?\n+(?:\*By\s+[^\n]+\r?\n+(?:(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}[^\n]*\r?\n+)?)?(?:---\r?\n+)?/;
	if (!headerPattern.test(rest)) {
		return markdownBody;
	}
	return `${prefix}${rest.replace(headerPattern, '')}`;
}

/**
 * Remove a redundant inline "## Table of Contents" anchor list when the post
 * has enough section headings for the floating TOC sidebar (issue #96).
 */
export function stripInlineToc(markdownBody: string): string {
	const nonTocHeadings = (markdownBody.match(/^#{2,3}\s+(?!Table of Contents\b).+$/gm) ?? [])
		.length;
	if (nonTocHeadings < 2) return markdownBody;

	return markdownBody.replace(
		/^##\s+Table of Contents[ \t]*\r?\n+(?:[ \t]*(?:[-*]|\d+\.)\s+\[[^\]]+\]\(#[^)]+\)[^\n]*\r?\n+)+(?:\s*---\s*\r?\n+)?/m,
		''
	);
}

function stripInlineMarkdown(text: string): string {
	return text
		.replace(/<[^>]+>/g, '')
		.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
		.replace(/[`*_~]/g, '')
		.trim();
}

export interface RenderedBlogDocument {
	html: string;
	toc: TocEntry[];
	readingTimeMinutes: number;
	hasMath: boolean;
}

function transformScrollyDirectives(markdown: string): string {
	const { text: stashed, stash } = stashFencedCode(markdown);
	const pattern = /^:::scrolly[ \t]*\r?\n([\s\S]*?)\r?\n:::[ \t]*$/gm;
	const transformed = stashed.replace(pattern, (_m, inner: string) => {
		const chunks = inner
			.split(/\r?\n---\r?\n/)
			.map((part) => part.trim())
			.filter(Boolean);
		if (chunks.length === 0) return '';
		const stepBlocks = chunks
			.map(
				(chunk, idx) =>
					`<div class="md-scrolly-step" data-scrolly-step data-active="${idx === 0 ? 'true' : 'false'}">\n\n${chunk}\n\n</div>`
			)
			.join('\n\n');
		return `<section class="md-scrolly" data-scrolly>\n\n${stepBlocks}\n\n</section>`;
	});
	return restoreFencedCode(transformed, stash);
}

/**
 * Render blog markdown into validated HTML plus extracted TOC entries and
 * estimated reading time.
 */
export async function renderBlogDocument(
	rawBody: string,
	options: { stripLeadingH1?: boolean } = {}
): Promise<RenderedBlogDocument> {
	const { body: linted } = lintBlogBody(rawBody);
	const withoutH1 = options.stripLeadingH1 ? stripLeadingH1(linted) : linted;
	const withoutInlineToc = stripInlineToc(withoutH1);
	const withScrolly = transformScrollyDirectives(withoutInlineToc);
	const { markdown: withMath, hasMath } = renderDisplayMathOutsideFences(withScrolly);
	const highlighter = await getHighlighter();

	const markedInstance = new Marked({
		gfm: true,
		breaks: false
	});

	const seenHeadingSlugs = new Map<string, number>();
	const toc: TocEntry[] = [];
	const lexed = markedInstance.lexer(withMath);

	const renderer: Partial<Renderer> = {
		heading(this: Renderer, { tokens, text, depth }: Tokens.Heading) {
			const baseSlug = headingSlug(text) || `section-${depth}`;
			const prev = seenHeadingSlugs.get(baseSlug) ?? 0;
			seenHeadingSlugs.set(baseSlug, prev + 1);
			const id = prev === 0 ? baseSlug : `${baseSlug}-${prev}`;
			const innerHtml = this.parser.parseInline(tokens);
			if (depth === 2 || depth === 3) {
				const plain = stripInlineMarkdown(text);
				if (plain && plain.toLowerCase() !== 'table of contents') {
					toc.push({ id, text: plain, depth });
				}
			}
			return `<h${depth} id="${id}">${innerHtml}</h${depth}>\n`;
		},
		code({ text, lang }: Tokens.Code) {
			const rawLang = (lang ?? '').trim().split(/\s+/)[0].toLowerCase();
			const resolved = LANG_ALIASES[rawLang] ?? rawLang;
			const label = rawLang || 'text';

			let codeHtml: string;
			if (resolved && highlighter.getLoadedLanguages().includes(resolved)) {
				codeHtml = highlighter.codeToHtml(text, {
					lang: resolved,
					themes: {
						light: 'github-light-high-contrast',
						dark: 'vitesse-dark'
					},
					colorReplacements: {
						'vitesse-dark': {
							'#758575dd': '#869986'
						}
					},
					defaultColor: false
				});
			} else {
				codeHtml = `<pre class="shiki"><code>${escapeHtml(text)}</code></pre>`;
			}

			return (
				`<div class="code-block" data-lang="${escapeHtml(label)}">` +
				`<div class="code-block-header">` +
				`<span class="code-block-lang">${escapeHtml(label)}</span>` +
				`<button type="button" class="code-copy-btn" aria-label="Copy code">COPY</button>` +
				`</div>` +
				`${codeHtml}` +
				`</div>\n`
			);
		}
	};

	markedInstance.use({ renderer });
	const html = markedInstance.parser(lexed);

	return {
		html,
		toc,
		readingTimeMinutes: estimateReadingTime(withoutInlineToc),
		hasMath
	};
}

/**
 * Render blog markdown into validated HTML with Shiki highlighting, KaTeX math,
 * heading anchor IDs, and copyable code-block wrappers.
 */
export async function renderBlogMarkdown(rawBody: string): Promise<string> {
	const { html } = await renderBlogDocument(rawBody);
	return html;
}

const SVG_INTERNAL_TAGS = ['svg', 'text', 'rect', 'line', 'circle', 'path', 'g', 'defs', 'marker'];
const P_WRAPS_SVG = new RegExp(`<p\\b[^>]*>\\s*<(?:${SVG_INTERNAL_TAGS.join('|')}|!--)\\b`, 'gi');
const SVG_OPEN = /<svg\b[^>]*>/gi;
const SVG_CLOSE = /<\/svg\s*>/gi;
const SVG_BLOCK = /<svg\b[^>]*>[\s\S]*?<\/svg\s*>/gi;
const HAS_ROLE_IMG = /role\s*=\s*"img"/i;
const HAS_TITLE_CHILD = /<title\b[^>]*>/i;

function lineOf(html: string, offset: number): number {
	return html.slice(0, offset).split('\n').length;
}

/**
 * Scan rendered HTML for SVG parsing / accessibility regressions.
 */
export function validateRenderedHtml(html: string): ValidationIssue[] {
	const issues: ValidationIssue[] = [];

	P_WRAPS_SVG.lastIndex = 0;
	let match: RegExpExecArray | null;
	while ((match = P_WRAPS_SVG.exec(html)) !== null) {
		issues.push({
			kind: 'p-wraps-svg',
			line: lineOf(html, match.index),
			snippet: html.slice(match.index, match.index + 120)
		});
	}

	const nOpen = html.match(SVG_OPEN)?.length ?? 0;
	const nClose = html.match(SVG_CLOSE)?.length ?? 0;
	if (nOpen !== nClose) {
		issues.push({
			kind: 'svg-tag-mismatch',
			line: null,
			snippet: `<svg> opens=${nOpen}, </svg> closes=${nClose}`
		});
	}

	SVG_BLOCK.lastIndex = 0;
	while ((match = SVG_BLOCK.exec(html)) !== null) {
		const block = match[0];
		const line = lineOf(html, match.index);
		if (!HAS_TITLE_CHILD.test(block)) {
			issues.push({
				kind: 'svg-missing-title',
				line,
				snippet: block.slice(0, 120)
			});
		}
		const openTag = block.match(/<svg\b[^>]*>/i)?.[0];
		if (openTag && !HAS_ROLE_IMG.test(openTag)) {
			issues.push({
				kind: 'svg-missing-role',
				line,
				snippet: openTag
			});
		}
	}

	return issues;
}
