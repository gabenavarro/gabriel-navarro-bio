import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	getAppMode,
	getPrivateArtifactsBucket,
	getPublicArtifactsBucket,
	readBucketObject,
	sanitizeArtifactPath
} from '#lib/server/artifacts.js';
import { getEffectivePostBySlug } from '#lib/server/blogs.js';
import { getVisibilityStore, resolveEffectiveVisibility } from '#lib/server/visibility.js';

export const prerender = false;

const ALLOWED_KINDS = new Set(['blog', 'project', 'page']);

export const GET: RequestHandler = async ({ params, locals }) => {
	const { kind, slug } = params;
	if (!ALLOWED_KINDS.has(kind)) {
		error(404, 'Media not found');
	}

	const cleanSlug = sanitizeArtifactPath(slug);
	const cleanFile = sanitizeArtifactPath(params.file);
	if (!cleanSlug || cleanSlug.includes('/') || !cleanFile) {
		error(404, 'Media not found');
	}

	const appMode = getAppMode();
	const isStudioOwner = appMode === 'studio' && locals.isVaultOwner;

	let isPublic: boolean;
	if (kind === 'blog') {
		const pubPost = await getEffectivePostBySlug(cleanSlug, { allowPrivate: false });
		isPublic = Boolean(pubPost);
	} else {
		const visDoc = await getVisibilityStore().getDoc(kind as 'project' | 'page', cleanSlug);
		isPublic = resolveEffectiveVisibility('private', visDoc) === 'public';
	}

	if (!isPublic && !isStudioOwner) {
		error(404, 'Media not found');
	}

	const prefix =
		kind === 'blog' ? `blogs/${cleanSlug}/${cleanFile}` : `projects/${cleanSlug}/${cleanFile}`;
	let obj = isPublic ? await readBucketObject(getPublicArtifactsBucket(), prefix) : null;
	if (!obj && isStudioOwner) {
		obj = await readBucketObject(getPrivateArtifactsBucket(), prefix);
	}
	if (!obj) {
		error(404, 'Media not found');
	}

	// Disallow inline active content serving (HTML/JS/SVG XSS prevention).
	const lowered = obj.contentType.toLowerCase();
	const headers = new Headers({
		'Content-Type': obj.contentType,
		'X-Content-Type-Options': 'nosniff',
		'Cache-Control': isPublic ? 'public, max-age=3600' : 'private, no-store, max-age=0'
	});
	if (!isPublic) {
		headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
		headers.set('Referrer-Policy', 'no-referrer');
	}
	if (lowered.includes('html') || lowered.includes('svg') || lowered.includes('javascript')) {
		headers.set('Content-Security-Policy', "sandbox; default-src 'none'");
	}

	return new Response(new Uint8Array(obj.body), { headers });
};
