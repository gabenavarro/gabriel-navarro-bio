import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
	parseBlogMarkdown,
	slugifyTitle,
	type BlogPost,
	type BlogPostMeta,
	type BlogValidationIssue,
	type TocEntry
} from '#lib/server/blog-frontmatter.js';
import { renderBlogDocument, validateRenderedHtml } from '#lib/server/blog-markdown.js';
import { getVisibilityStore, resolveEffectiveVisibility } from '#lib/server/visibility.js';

export type BlogSummary = BlogPostMeta & {
	slug: string;
	filename: string;
	readingTimeMinutes: number;
};

export interface StudioBlogRow extends BlogSummary {
	effectiveVisibility: 'public' | 'private';
	gitDefaultVisibility: 'public' | 'private';
	visibilityMode: 'inherit' | 'force_private' | 'force_public';
	visibilityVersion: number;
	validationIssues: BlogValidationIssue[];
}

const BLOGS_DIR = path.resolve(process.cwd(), 'assets/blogs');
const BUNDLE_PATH = path.resolve(process.cwd(), 'build/server/blog-bundle.json');

let cachedPostsPromise: Promise<BlogPost[]> | null = null;

export async function loadAllPostsFromDisk(): Promise<BlogPost[]> {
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
		const count = usedSlugs.get(baseSlug) ?? 0;
		usedSlugs.set(baseSlug, count + 1);
		if (count > 0) {
			slug = `${baseSlug}-${count + 1}`;
		}

		const rendered = await renderBlogDocument(parsed.body, { stripLeadingH1: true });
		const bodyHtml = rendered.html;
		const toc: TocEntry[] = rendered.toc;
		const readingTimeMinutes = rendered.readingTimeMinutes;
		const hasMath = rendered.hasMath;
		const validationIssues = validateRenderedHtml(bodyHtml);

		if (!parsed.meta.disabled && validationIssues.length > 0) {
			const summary = validationIssues
				.map((i) => `${i.kind} (line ${i.line ?? '?'}): ${i.snippet.slice(0, 80)}`)
				.join('; ');
			throw new Error(`Blog HTML validation failed for ${filename}: ${summary}`);
		}

		posts.push({
			...parsed.meta,
			slug,
			filename,
			body: parsed.body,
			bodyHtml,
			readingTimeMinutes,
			toc,
			hasMath,
			validationIssues
		});
	}

	// Sort newest first; break equal-date ties by filename descending.
	posts.sort((a, b) => {
		const dateDiff = Date.parse(b.date) - Date.parse(a.date);
		if (dateDiff !== 0) return dateDiff;
		return b.filename.localeCompare(a.filename);
	});

	return posts;
}

async function loadPostsFromBundleOrDisk(): Promise<BlogPost[]> {
	if (existsSync(BLOGS_DIR)) {
		return loadAllPostsFromDisk();
	}
	if (existsSync(BUNDLE_PATH)) {
		const raw = await fs.readFile(BUNDLE_PATH, 'utf-8');
		const parsed = JSON.parse(raw) as { version: number; posts: BlogPost[] };
		if (Array.isArray(parsed.posts)) {
			return parsed.posts;
		}
	}
	return [];
}

function toSummary(post: BlogPost): BlogSummary {
	const {
		body: _b,
		bodyHtml: _bh,
		toc: _t,
		hasMath: _hm,
		validationIssues: _vi,
		...summary
	} = post;
	void _b;
	void _bh;
	void _t;
	void _hm;
	void _vi;
	return summary;
}

export function resetBlogCacheForTests(): void {
	cachedPostsPromise = null;
}

export async function getAllPosts(
	options: { includeDisabled?: boolean } = {}
): Promise<BlogPost[]> {
	if (!cachedPostsPromise) {
		cachedPostsPromise = loadPostsFromBundleOrDisk();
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

export async function getEffectivePublicPosts(): Promise<BlogPost[]> {
	const [all, visMap] = await Promise.all([
		getAllPosts({ includeDisabled: true }),
		getVisibilityStore().getSnapshot()
	]);
	return all.filter((post) => {
		const doc = visMap.get(`blog:${post.slug}`);
		const defaultVis = post.disabled ? 'private' : 'public';
		return resolveEffectiveVisibility(defaultVis, doc) === 'public';
	});
}

export async function getEffectivePublicPostSummaries(): Promise<BlogSummary[]> {
	const posts = await getEffectivePublicPosts();
	return posts.map(toSummary);
}

export async function getEffectivePostBySlug(
	slug: string,
	options: { allowPrivate?: boolean } = {}
): Promise<(BlogPost & { effectiveVisibility: 'public' | 'private' }) | undefined> {
	const [all, visMap] = await Promise.all([
		getAllPosts({ includeDisabled: true }),
		getVisibilityStore().getSnapshot()
	]);
	const post = all.find((p) => p.slug === slug);
	if (!post) return undefined;
	const doc = visMap.get(`blog:${post.slug}`);
	const defaultVis = post.disabled ? 'private' : 'public';
	const effectiveVisibility = resolveEffectiveVisibility(defaultVis, doc);
	if (effectiveVisibility !== 'public' && !options.allowPrivate) {
		return undefined;
	}
	return { ...post, effectiveVisibility };
}

export async function getEffectivePostById(
	id: string,
	options: { allowPrivate?: boolean } = {}
): Promise<(BlogPost & { effectiveVisibility: 'public' | 'private' }) | undefined> {
	const normalized = id.trim().toLowerCase();
	const [all, visMap] = await Promise.all([
		getAllPosts({ includeDisabled: true }),
		getVisibilityStore().getSnapshot()
	]);
	const post = all.find((p) => p.id.toLowerCase() === normalized);
	if (!post) return undefined;
	const doc = visMap.get(`blog:${post.slug}`);
	const defaultVis = post.disabled ? 'private' : 'public';
	const effectiveVisibility = resolveEffectiveVisibility(defaultVis, doc);
	if (effectiveVisibility !== 'public' && !options.allowPrivate) {
		return undefined;
	}
	return { ...post, effectiveVisibility };
}

export async function getStudioBlogList(): Promise<StudioBlogRow[]> {
	const [all, visMap] = await Promise.all([
		getAllPosts({ includeDisabled: true }),
		getVisibilityStore().getSnapshot()
	]);
	return all.map((post) => {
		const doc = visMap.get(`blog:${post.slug}`);
		const gitDefaultVisibility: 'public' | 'private' = post.disabled ? 'private' : 'public';
		const effectiveVisibility = resolveEffectiveVisibility(gitDefaultVisibility, doc);
		return {
			...toSummary(post),
			effectiveVisibility,
			gitDefaultVisibility,
			visibilityMode: doc?.mode ?? 'inherit',
			visibilityVersion: doc?.version ?? 0,
			validationIssues: post.validationIssues ?? []
		};
	});
}

export async function isPostCurrentlyPublic(postId: string): Promise<boolean> {
	const found = await getEffectivePostById(postId, { allowPrivate: false });
	return Boolean(found);
}

export async function getAdjacentPosts(
	id: string,
	options: { publicOnly?: boolean } = {}
): Promise<{ prev: BlogSummary | null; next: BlogSummary | null }> {
	const posts = options.publicOnly
		? await getEffectivePublicPosts()
		: await getAllPosts({ includeDisabled: false });
	const idx = posts.findIndex((p) => p.id === id);
	if (idx === -1) return { prev: null, next: null };
	const next = idx > 0 ? toSummary(posts[idx - 1]) : null;
	const prev = idx < posts.length - 1 ? toSummary(posts[idx + 1]) : null;
	return { prev, next };
}

export async function getRelatedPosts(
	postId: string,
	limit = 3,
	options: { publicOnly?: boolean } = {}
): Promise<BlogSummary[]> {
	const posts = options.publicOnly
		? await getEffectivePublicPostSummaries()
		: await getAllPostSummaries();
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
