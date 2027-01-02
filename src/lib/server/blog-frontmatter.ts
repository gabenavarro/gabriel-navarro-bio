import { parse as parseYaml } from 'yaml';
import { BLOG_COVER_DIMENSIONS, type BlogCategory, type BlogCoverAspect } from '#lib/data/blogs.js';

export { BLOG_COVER_DIMENSIONS, type BlogCategory, type BlogCoverAspect };

export interface BlogPostMeta {
	id: string;
	title: string;
	date: string;
	tags: string[];
	description: string;
	image: string;
	coverAspect?: BlogCoverAspect;
	coverCaption?: string;
	layout?: 'standard' | 'editorial';
	type: 'note' | 'article';
	category: BlogCategory;
	featured: boolean;
	draft: boolean;
	disabled: boolean;
	views: number;
	likes: number;
}

export interface ParsedBlogMarkdown {
	meta: BlogPostMeta;
	body: string;
	format: 'legacy' | 'yaml';
}

export interface TocEntry {
	id: string;
	text: string;
	depth: 2 | 3;
}

export interface BlogValidationIssue {
	kind: 'p-wraps-svg' | 'svg-tag-mismatch' | 'svg-missing-title' | 'svg-missing-role';
	line: number | null;
	snippet: string;
}

export interface BlogPost extends BlogPostMeta {
	slug: string;
	filename: string;
	body: string;
	bodyHtml: string;
	readingTimeMinutes: number;
	toc: TocEntry[];
	hasMath?: boolean;
	validationIssues?: BlogValidationIssue[];
}

/**
 * Derive a URL-safe slug from a post title, matching python-slugify behavior.
 */
export function slugifyTitle(title: string): string {
	return title
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

function splitFrontmatter(text: string): {
	format: 'legacy' | 'yaml';
	frontmatter: string;
	body: string;
} {
	const lines = text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
	const firstIdx = lines.findIndex((ln) => ln.trim().length > 0);
	if (firstIdx === -1) {
		throw new Error("File missing frontmatter; expected '@{...}' or '---' delimiter");
	}

	const first = lines[firstIdx].trimStart();

	if (first.startsWith('@{')) {
		const endIdx = lines.findIndex((ln, idx) => idx > firstIdx && ln.trim() === '}');
		if (endIdx === -1) {
			throw new Error("Closing '}' for legacy frontmatter not found");
		}
		const innerLines: string[] = [];
		const head = first.slice('@{'.length);
		if (head.trim().length > 0) {
			innerLines.push(head);
		}
		innerLines.push(...lines.slice(firstIdx + 1, endIdx));
		return {
			format: 'legacy',
			frontmatter: innerLines.join(''),
			body: lines.slice(endIdx + 1).join('')
		};
	}

	if (first.startsWith('---')) {
		const endIdx = lines.findIndex((ln, idx) => idx > firstIdx && ln.trim() === '---');
		if (endIdx === -1) {
			throw new Error("Closing '---' for YAML frontmatter not found");
		}
		return {
			format: 'yaml',
			frontmatter: lines.slice(firstIdx + 1, endIdx).join(''),
			body: lines.slice(endIdx + 1).join('')
		};
	}

	throw new Error("File missing frontmatter; expected '@{...}' or '---' delimiter");
}

function parseLegacyValue(rawVal: string): unknown {
	const val = rawVal.trim();
	if (val === 'true' || val === 'True') return true;
	if (val === 'false' || val === 'False') return false;
	if (/^-?\d+$/.test(val)) return Number.parseInt(val, 10);

	// Array like ['a', 'b'] or ["a", "b"]
	if (val.startsWith('[') && val.endsWith(']')) {
		const inner = val.slice(1, -1).trim();
		if (!inner) return [];
		const items: string[] = [];
		const itemRegex = /'([^']*)'|"([^"]*)"/g;
		let match: RegExpExecArray | null;
		while ((match = itemRegex.exec(inner)) !== null) {
			items.push(match[1] ?? match[2] ?? '');
		}
		if (items.length > 0) return items;
	}

	// Handle double-wrapped quotes found in legacy files (e.g. ""..."" in 0020)
	if (val.startsWith('""') && val.endsWith('""') && val.length >= 4) {
		return val.slice(2, -2).replace(/\\"/g, '"').trim();
	}

	// Standard single- or double-quoted string, tolerating unescaped inner quotes
	if (
		(val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
		(val.startsWith("'") && val.endsWith("'") && val.length >= 2)
	) {
		const quote = val[0];
		const inner = val.slice(1, -1);
		return quote === '"' ? inner.replace(/\\"/g, '"') : inner.replace(/\\'/g, "'");
	}

	return val;
}

function parseLegacyFrontmatter(frontmatter: string): Record<string, unknown> {
	const meta: Record<string, unknown> = {};
	for (const rawLine of frontmatter.split(/\r?\n/)) {
		const line = rawLine.trim();
		if (!line || !line.includes('=')) continue;
		const eqIdx = line.indexOf('=');
		const key = line.slice(0, eqIdx).trim();
		const val = line.slice(eqIdx + 1).trim();
		meta[key] = parseLegacyValue(val);
	}
	return meta;
}

function parseBool(value: unknown, field: string, source: string): boolean {
	if (typeof value === 'boolean') return value;
	if (typeof value === 'string') {
		const norm = value.trim().toLowerCase();
		if (norm === 'true') return true;
		if (norm === 'false') return false;
	}
	throw new Error(`Invalid boolean for '${field}' in ${source}: ${String(value)}`);
}

function parseNumber(value: unknown, fallback = 0): number {
	if (typeof value === 'number' && Number.isFinite(value)) return value;
	if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) {
		return Number.parseInt(value.trim(), 10);
	}
	return fallback;
}

function requireString(value: unknown, field: string, source: string): string {
	if (typeof value !== 'string' || !value.trim()) {
		throw new Error(`Missing or empty '${field}' in ${source}`);
	}
	return value.trim();
}

function resolveCategory(
	rawCategory: unknown,
	tags: string[],
	postType: 'note' | 'article',
	source: string
): BlogCategory {
	if (typeof rawCategory === 'string' && rawCategory.trim()) {
		const norm = rawCategory.trim().toLowerCase();
		if (norm === 'paper-note' || norm === 'essay' || norm === 'guide') {
			return norm;
		}
		throw new Error(
			`Invalid category '${norm}' in ${source}; expected 'paper-note', 'essay', or 'guide'`
		);
	}

	if (tags.some((t) => t.toLowerCase() === 'journal club')) {
		return 'paper-note';
	}
	return postType === 'article' ? 'essay' : 'guide';
}

export function parseBlogMarkdown(rawText: string, source = '<memory>'): ParsedBlogMarkdown {
	const { format, frontmatter, body } = splitFrontmatter(rawText);

	let rawData: Record<string, unknown>;
	if (format === 'legacy') {
		rawData = parseLegacyFrontmatter(frontmatter);
	} else {
		const parsed: unknown = parseYaml(frontmatter);
		if (parsed === null || parsed === undefined) {
			rawData = {};
		} else if (typeof parsed === 'object' && !Array.isArray(parsed)) {
			rawData = parsed as Record<string, unknown>;
		} else {
			throw new Error(`YAML frontmatter must be a mapping at the top level in ${source}`);
		}
	}

	if (!body || !body.trim()) {
		throw new Error(`Blog body must be non-empty in ${source}`);
	}

	const id = requireString(rawData.id, 'id', source);
	const title = requireString(rawData.title, 'title', source);
	const rawDate = rawData.date instanceof Date ? rawData.date.toISOString() : rawData.date;
	const date = requireString(rawDate, 'date', source);
	if (Number.isNaN(Date.parse(date))) {
		throw new Error(`Invalid date '${date}' in ${source}`);
	}

	const description = requireString(rawData.description, 'description', source);
	const image = requireString(rawData.image, 'image', source);

	if (!Array.isArray(rawData.tags)) {
		throw new Error(`'tags' must be an array in ${source}`);
	}
	const tags = rawData.tags.map((t) => String(t).trim()).filter(Boolean);

	const rawType =
		typeof rawData.type === 'string'
			? rawData.type.trim()
			: rawData.type === undefined
				? 'note'
				: '';
	if (rawType !== 'note' && rawType !== 'article') {
		throw new Error(`Invalid type '${rawType}' in ${source}; expected 'note' or 'article'`);
	}

	const category = resolveCategory(rawData.category, tags, rawType, source);
	let coverAspect: BlogCoverAspect | undefined;
	if (typeof rawData.coverAspect === 'string' && rawData.coverAspect.trim()) {
		const norm = rawData.coverAspect.trim().toLowerCase();
		if (norm === 'portrait' || norm === 'square' || norm === 'landscape' || norm === 'wide') {
			coverAspect = norm;
		} else {
			throw new Error(
				`Invalid coverAspect '${norm}' in ${source}; expected 'portrait', 'square', 'landscape', or 'wide'`
			);
		}
	}
	const coverCaption =
		typeof rawData.coverCaption === 'string' && rawData.coverCaption.trim()
			? rawData.coverCaption.trim()
			: undefined;
	let layout: 'standard' | 'editorial' | undefined;
	if (typeof rawData.layout === 'string' && rawData.layout.trim()) {
		const norm = rawData.layout.trim().toLowerCase();
		if (norm === 'standard' || norm === 'editorial') {
			layout = norm;
		} else {
			throw new Error(`Invalid layout '${norm}' in ${source}; expected 'standard' or 'editorial'`);
		}
	}
	const featured = parseBool(rawData.featured ?? false, 'featured', source);
	const draft = parseBool(rawData.draft ?? rawData.disabled ?? false, 'draft', source);
	const views = parseNumber(rawData.views, 0);
	const likes = parseNumber(rawData.likes, 0);

	return {
		format,
		body,
		meta: {
			id,
			title,
			date,
			tags,
			description,
			image,
			coverAspect,
			coverCaption,
			layout,
			type: rawType,
			category,
			featured,
			draft,
			disabled: draft,
			views,
			likes
		}
	};
}
