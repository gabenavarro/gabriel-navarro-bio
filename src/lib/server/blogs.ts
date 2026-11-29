import fs from 'node:fs/promises';
import path from 'node:path';
import {
	parseBlogMarkdown,
	slugifyTitle,
	type BlogPost,
	type BlogPostMeta
} from '#lib/server/blog-frontmatter.js';
import { renderBlogMarkdown, validateRenderedHtml } from '#lib/server/blog-markdown.js';

export type BlogSummary = BlogPostMeta & {
	slug: string;
	filename: string;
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
		if (!parsed.meta.disabled) {
			bodyHtml = await renderBlogMarkdown(parsed.body);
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
			bodyHtml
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
	return posts.map(({ body: _b, bodyHtml: _bh, ...summary }) => {
		void _b;
		void _bh;
		return summary;
	});
}

export async function getPostBySlug(slug: string): Promise<BlogPost | undefined> {
	const posts = await getAllPosts({ includeDisabled: false });
	return posts.find((p) => p.slug === slug);
}

export async function getPostById(id: string): Promise<BlogPost | undefined> {
	const posts = await getAllPosts({ includeDisabled: false });
	return posts.find((p) => p.id === id);
}
