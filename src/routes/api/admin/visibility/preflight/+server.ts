import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { readProjectManifest, sanitizeArtifactPath } from '#lib/server/artifacts.js';
import { getAllPosts } from '#lib/server/blogs.js';
import type { ResourceKind } from '#lib/server/visibility.js';

export const prerender = false;

export interface PreflightCheck {
	id: string;
	label: string;
	passed: boolean;
	detail?: string;
}

export const GET: RequestHandler = async ({ url, locals }) => {
	const headers = {
		'Cache-Control': 'private, no-store, max-age=0',
		'X-Robots-Tag': 'noindex, nofollow, noarchive',
		'Referrer-Policy': 'no-referrer'
	};
	if (!locals.isVaultOwner) {
		return json({ error: 'Owner authentication required.' }, { status: 401, headers });
	}

	const kind = (url.searchParams.get('kind') ?? '').trim() as ResourceKind;
	const slug = sanitizeArtifactPath(url.searchParams.get('slug') ?? '');
	if (!slug || slug.includes('/') || (kind !== 'blog' && kind !== 'project' && kind !== 'page')) {
		return json({ error: 'Invalid kind or slug.' }, { status: 400, headers });
	}

	const checks: PreflightCheck[] = [];
	if (kind === 'blog') {
		const all = await getAllPosts({ includeDisabled: true });
		const post = all.find((p) => p.slug === slug);
		if (!post) {
			return json({ error: 'Blog post not found.' }, { status: 404, headers });
		}
		checks.push({
			id: 'description',
			label: 'Non-empty meta description',
			passed: post.description.trim().length >= 20,
			detail: `${post.description.trim().length} chars`
		});
		checks.push({
			id: 'html-validation',
			label: 'Rendered HTML/SVG validation clean',
			passed: (post.validationIssues?.length ?? 0) === 0,
			detail:
				(post.validationIssues?.length ?? 0) === 0
					? '0 issues'
					: `${post.validationIssues?.length} issue(s)`
		});
		const hasMarkers = /\b(TODO|TBD|COMING SOON)\b/i.test(post.body);
		checks.push({
			id: 'draft-markers',
			label: 'No TODO / TBD / COMING SOON markers',
			passed: !hasMarkers
		});
		checks.push({
			id: 'cover-image',
			label: 'Cover image path set',
			passed: post.image.trim().length > 0,
			detail: post.image
		});
	} else {
		const manifest =
			(await readProjectManifest<{ title?: string; subtitle?: string; sections?: unknown[] }>(
				slug,
				'private'
			)) ??
			(await readProjectManifest<{ title?: string; subtitle?: string; sections?: unknown[] }>(
				slug,
				'public'
			));
		checks.push({
			id: 'manifest',
			label: 'Project manifest present',
			passed: Boolean(manifest)
		});
		checks.push({
			id: 'title-subtitle',
			label: 'Title and subtitle populated',
			passed: Boolean(manifest?.title?.trim() && manifest?.subtitle?.trim())
		});
		checks.push({
			id: 'sections',
			label: 'At least one content section',
			passed: Array.isArray(manifest?.sections) && manifest.sections.length > 0
		});
	}

	const ready = checks.every((c) => c.passed);
	return json({ kind, slug, ready, checks }, { headers });
};
