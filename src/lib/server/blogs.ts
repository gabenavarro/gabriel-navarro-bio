import fs from 'node:fs/promises';
import path from 'node:path';
import {
	parseBlogMarkdown,
	slugifyTitle,
	type BlogPost,
	type BlogPostMeta,
	type TocEntry
} from '#lib/server/blog-frontmatter.js';
import { renderBlogDocument, validateRenderedHtml } from '#lib/server/blog-markdown.js';

export type BlogSummary = BlogPostMeta & {
	slug: string;
	filename: string;
	readingTimeMinutes: number;
};

const BLOGS_DIR = path.resolve(process.cwd(), 'assets/blogs');

let cachedPostsPromise: Promise<BlogPost[]> | null = null;

async function loadAllPostsFromDisk(): Promise<BlogPost[]> {
	const entries = await fs.readdir(BLOGS_DIR, { withFileTypes: true });
	const mdFiles = entries
		.filter((e) => e.isFile() && e.name.endsWith('.md'))
		.map((e) => e.name)
		.sort((a, b) => a.localeCompare(b));

	const posts: BlogPost[] = [];
	const usedSlugs = new Map<string, number>();

	for (const filename of mdFiles) {
		const fullPath = path.join(BLOGS_DIR, filename);
		const rawText = await fs.readFile(fullPath, 'utf-8');
		const parsed = parseBlogMarkdown(rawText, filename);

		const baseSlug = slugifyTitle(parsed.meta.title) || parsed.meta.id;
		let slug = baseSlug;
		if (!parsed.meta.disabled) {
			const count = usedSlugs.get(baseSlug) ?? 0;
			usedSlugs.set(baseSlug, count + 1);
			if (count > 0) {
				slug = `${baseSlug}-${count + 1}`;
			}
		}

		let bodyHtml = '';
		let toc: TocEntry[] = [];
		let readingTimeMinutes = 1;
		let hasMath = false;
		if (!parsed.meta.disabled) {
			const rendered = await renderBlogDocument(parsed.body, { stripLeadingH1: true });
			bodyHtml = rendered.html;
			toc = rendered.toc;
			readingTimeMinutes = rendered.readingTimeMinutes;
			hasMath = rendered.hasMath;
			const issues = validateRenderedHtml(bodyHtml);
			if (issues.length > 0) {
				const summary = issues
					.map((i) => `${i.kind} (line ${i.line ?? '?'}): ${i.snippet.slice(0, 80)}`)
					.join('; ');
				throw new Error(`Blog HTML validation failed for ${filename}: ${summary}`);
			}
		}

		posts.push({
			...parsed.meta,
			slug,
			filename,
			body: parsed.body,
			bodyHtml,
			readingTimeMinutes,
			toc,
			hasMath
		});
	}

	// Sort newest first; break equal-date ties by filename descending (e.g. 0020 before 0019 before 0018)
	posts.sort((a, b) => {
		const dateDiff = Date.parse(b.date) - Date.parse(a.date);
		if (dateDiff !== 0) return dateDiff;
		return b.filename.localeCompare(a.filename);
	});

	return posts;
}

function toSummary(post: BlogPost): BlogSummary {
	const { body: _b, bodyHtml: _bh, toc: _t, hasMath: _hm, ...summary } = post;
	void _b;
	void _bh;
	void _t;
	void _hm;
	return summary;
}

export async function getAllPosts(
	options: { includeDisabled?: boolean } = {}
): Promise<BlogPost[]> {
	if (!cachedPostsPromise) {
		cachedPostsPromise = loadAllPostsFromDisk();
	}
	const all = await cachedPostsPromise;
	if (options.includeDisabled) return all;
	return all.filter((p) => !p.disabled);
}

export async function getAllPostSummaries(): Promise<BlogSummary[]> {
	const posts = await getAllPosts({ includeDisabled: false });
	return posts.map(toSummary);
}

/** Return the flagged featured active post, falling back to the newest post. */
export async function getFeaturedPost(): Promise<BlogSummary | null> {
	const summaries = await getAllPostSummaries();
	return summaries.find((p) => p.featured) ?? summaries[0] ?? null;
}

export async function getPostBySlug(slug: string): Promise<BlogPost | undefined> {
	const posts = await getAllPosts({ includeDisabled: false });
	return posts.find((p) => p.slug === slug);
}

export async function getPostById(id: string): Promise<BlogPost | undefined> {
	const posts = await getAllPosts({ includeDisabled: false });
	return posts.find((p) => p.id === id);
}

export async function getAdjacentPosts(
	id: string
): Promise<{ prev: BlogSummary | null; next: BlogSummary | null }> {
	const posts = await getAllPosts({ includeDisabled: false });
	const idx = posts.findIndex((p) => p.id === id);
	if (idx === -1) return { prev: null, next: null };
	// Posts are sorted newest-first: idx - 1 is newer ("next"), idx + 1 is older ("prev")
	const next = idx > 0 ? toSummary(posts[idx - 1]) : null;
	const prev = idx < posts.length - 1 ? toSummary(posts[idx + 1]) : null;
	return { prev, next };
}

export async function getRelatedPosts(postId: string, limit = 3): Promise<BlogSummary[]> {
	const posts = await getAllPostSummaries();
	const current = posts.find((p) => p.id === postId);
	if (!current) return [];

	const currentTags = new Set(current.tags.map((t) => t.toLowerCase()));
	const scored = posts
		.filter((candidate) => candidate.id !== postId)
		.map((candidate) => {
			let sharedTags = 0;
			for (const tag of candidate.tags) {
				if (currentTags.has(tag.toLowerCase())) sharedTags += 1;
			}
			const sameCategory = candidate.category === current.category ? 1 : 0;
			const score = sharedTags * 3 + sameCategory;
			return { candidate, score };
		});

	scored.sort(
		(a, b) => b.score - a.score || Date.parse(b.candidate.date) - Date.parse(a.candidate.date)
	);
	return scored.slice(0, limit).map((item) => item.candidate);
}
