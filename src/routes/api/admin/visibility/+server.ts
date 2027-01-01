import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	demoteProjectArtifacts,
	getAppMode,
	getPrivateArtifactsBucket,
	getPublicArtifactsBucket,
	promoteProjectArtifacts,
	sanitizeArtifactPath
} from '#lib/server/artifacts.js';
import { isFreshVaultSession } from '#lib/server/auth.js';
import { getAllPosts } from '#lib/server/blogs.js';
import {
	getVisibilityStore,
	VisibilityConflictError,
	type ResourceKind,
	type VisibilityMode
} from '#lib/server/visibility.js';

export const prerender = false;

const PRIVATE_HEADERS = {
	'Cache-Control': 'private, no-store, max-age=0',
	'X-Robots-Tag': 'noindex, nofollow, noarchive',
	'Referrer-Policy': 'no-referrer'
};

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.isVaultOwner) {
		return json(
			{ error: 'Owner authentication required.' },
			{ status: 401, headers: PRIVATE_HEADERS }
		);
	}
	const store = getVisibilityStore();
	const [snap, audit] = await Promise.all([store.getSnapshot(), store.listAuditLog(40)]);
	return json(
		{
			backend: store.backend,
			docs: Array.from(snap.values()),
			audit
		},
		{ headers: PRIVATE_HEADERS }
	);
};

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.isVaultOwner) {
		return json(
			{ error: 'Owner authentication required.' },
			{ status: 401, headers: PRIVATE_HEADERS }
		);
	}

	let payload: {
		kind?: unknown;
		slug?: unknown;
		mode?: unknown;
		expectedVersion?: unknown;
		note?: unknown;
	};
	try {
		payload = (await request.json()) as typeof payload;
	} catch {
		return json({ error: 'Invalid JSON request body.' }, { status: 400, headers: PRIVATE_HEADERS });
	}

	const kind = (typeof payload.kind === 'string' ? payload.kind.trim() : '') as ResourceKind;
	const slug = sanitizeArtifactPath(typeof payload.slug === 'string' ? payload.slug : '');
	const mode = (typeof payload.mode === 'string' ? payload.mode.trim() : '') as VisibilityMode;
	const expectedVersion =
		typeof payload.expectedVersion === 'number' && Number.isInteger(payload.expectedVersion)
			? payload.expectedVersion
			: 0;
	const note = typeof payload.note === 'string' ? payload.note : undefined;

	if (!slug || slug.includes('/') || (kind !== 'blog' && kind !== 'project' && kind !== 'page')) {
		return json({ error: 'Invalid kind or slug.' }, { status: 400, headers: PRIVATE_HEADERS });
	}
	if (mode !== 'inherit' && mode !== 'force_private' && mode !== 'force_public') {
		return json({ error: 'Invalid visibility mode.' }, { status: 400, headers: PRIVATE_HEADERS });
	}

	// Promoting to public requires a fresh Google owner session (<15 min).
	if (mode === 'force_public' && !isFreshVaultSession(locals.sessionIat)) {
		return json(
			{
				error: 'Fresh Google sign-in required before promoting content to public.',
				reauthUrl: '/auth/google?returnTo=%2Fstudio'
			},
			{ status: 403, headers: PRIVATE_HEADERS }
		);
	}

	let postId: string | undefined;
	if (kind === 'blog') {
		const all = await getAllPosts({ includeDisabled: true });
		const found = all.find((p) => p.slug === slug);
		if (!found) {
			return json({ error: 'Blog post not found.' }, { status: 404, headers: PRIVATE_HEADERS });
		}
		postId = found.id;
	}

	// When promoting or demoting a project in studio mode with buckets configured, sync artifacts.
	let artifactSync: { copied?: number; removed?: number } | undefined;
	if (
		kind === 'project' &&
		getAppMode() === 'studio' &&
		getPublicArtifactsBucket() &&
		getPrivateArtifactsBucket()
	) {
		try {
			if (mode === 'force_public') {
				const res = await promoteProjectArtifacts(slug);
				artifactSync = { copied: res.copied };
			} else if (mode === 'force_private') {
				const res = await demoteProjectArtifacts(slug);
				artifactSync = { removed: res.removed };
			}
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Artifact sync failed';
			return json({ error: message }, { status: 502, headers: PRIVATE_HEADERS });
		}
	}

	const actorEmail = (process.env.OWNER_EMAIL ?? 'gchinonavarro@gmail.com').trim().toLowerCase();
	try {
		const doc = await getVisibilityStore().setVisibility({
			kind,
			slug,
			postId,
			mode,
			expectedVersion,
			actorEmail,
			note
		});
		return json({ ok: true, doc, artifactSync }, { headers: PRIVATE_HEADERS });
	} catch (err) {
		if (err instanceof VisibilityConflictError) {
			return json({ error: err.message }, { status: 409, headers: PRIVATE_HEADERS });
		}
		console.error('[admin/visibility] Update failed:', err);
		return json(
			{ error: 'Failed to update visibility.' },
			{ status: 503, headers: PRIVATE_HEADERS }
		);
	}
};
