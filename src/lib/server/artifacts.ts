const GCS_API_BASE = 'https://storage.googleapis.com/storage/v1';
const METADATA_TOKEN_URL =
	'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token';

const SAFE_SEGMENT = /^[a-z0-9][a-z0-9._-]{0,127}$/i;
const TOKEN_REFRESH_MARGIN_MS = 120_000;

interface CachedToken {
	accessToken: string;
	expiresAt: number;
}

export interface ProjectManifestSummary {
	slug: string;
	title: string;
	eyebrow?: string;
	subtitle: string;
	status?: string;
	tags: string[];
	updatedAt?: string;
}

let cachedAccessToken: CachedToken | null = null;

export function clearGcsTokenCacheForTests(): void {
	cachedAccessToken = null;
}

export function getAppMode(): 'web' | 'studio' {
	return (process.env.APP_MODE ?? 'web').trim().toLowerCase() === 'studio' ? 'studio' : 'web';
}

export function getPublicArtifactsBucket(): string {
	return (process.env.PUBLIC_ARTIFACTS_BUCKET ?? '').trim();
}

/**
 * Strict IAM/mode isolation: only `studio` mode may ever reference the private bucket.
 */
export function getPrivateArtifactsBucket(): string {
	if (getAppMode() !== 'studio') return '';
	return (process.env.PRIVATE_ARTIFACTS_BUCKET ?? '').trim();
}

export function sanitizeArtifactPath(rawPath: string): string | null {
	if (!rawPath) return null;
	if (rawPath.includes('\\') || rawPath.includes('\0') || /%2e|%2f|%5c/i.test(rawPath)) {
		return null;
	}
	const parts = rawPath
		.replace(/^\/+/, '')
		.split('/')
		.filter((p) => p.length > 0);
	if (parts.length === 0) return null;
	for (const part of parts) {
		if (part === '.' || part === '..' || !SAFE_SEGMENT.test(part)) {
			return null;
		}
	}
	return parts.join('/');
}

async function getAccessToken(fetcher: typeof fetch = globalThis.fetch): Promise<string | null> {
	const staticToken = process.env.SPOTLIGHT_GCS_ACCESS_TOKEN?.trim();
	if (staticToken) return staticToken;

	if (!process.env.K_SERVICE) {
		return null;
	}

	if (cachedAccessToken && cachedAccessToken.expiresAt - TOKEN_REFRESH_MARGIN_MS > Date.now()) {
		return cachedAccessToken.accessToken;
	}

	try {
		const res = await fetcher(METADATA_TOKEN_URL, {
			headers: { 'Metadata-Flavor': 'Google' },
			signal: AbortSignal.timeout(4000)
		});
		if (!res.ok) return null;
		const json = (await res.json()) as { access_token?: string; expires_in?: number };
		if (!json.access_token) return null;
		cachedAccessToken = {
			accessToken: json.access_token,
			expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000
		};
		return cachedAccessToken.accessToken;
	} catch {
		return null;
	}
}

async function gcsFetch(
	url: string,
	init: RequestInit = {},
	fetcher: typeof fetch = globalThis.fetch
): Promise<Response> {
	const doFetch = async (forceRefresh: boolean): Promise<Response> => {
		if (forceRefresh) cachedAccessToken = null;
		const headers = new Headers(init.headers);
		const token = await getAccessToken(fetcher);
		if (token) headers.set('authorization', `Bearer ${token}`);
		return fetcher(url, {
			...init,
			headers,
			signal: AbortSignal.timeout(10_000)
		});
	};

	let res = await doFetch(false);
	if (res.status === 401 && process.env.K_SERVICE) {
		res = await doFetch(true);
	}
	return res;
}

export async function listBucketObjects(
	bucket: string,
	prefix: string,
	fetcher: typeof fetch = globalThis.fetch
): Promise<string[]> {
	if (!bucket) return [];
	const url = `${GCS_API_BASE}/b/${encodeURIComponent(bucket)}/o?prefix=${encodeURIComponent(prefix)}&fields=items(name)`;
	const res = await gcsFetch(url, {}, fetcher);
	if (!res.ok) return [];
	const data = (await res.json()) as { items?: Array<{ name?: string }> };
	return (data.items ?? []).map((i) => i.name ?? '').filter(Boolean);
}

export async function readBucketObject(
	bucket: string,
	objectPath: string,
	fetcher: typeof fetch = globalThis.fetch
): Promise<{ body: Uint8Array; contentType: string } | null> {
	if (!bucket) return null;
	const clean = sanitizeArtifactPath(objectPath);
	if (!clean) return null;
	const url = `${GCS_API_BASE}/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(clean)}?alt=media`;
	const res = await gcsFetch(url, {}, fetcher);
	if (!res.ok) return null;
	const buf = new Uint8Array(await res.arrayBuffer());
	return {
		body: buf,
		contentType: res.headers.get('content-type') || 'application/octet-stream'
	};
}

export async function readProjectManifest<T = Record<string, unknown>>(
	slug: string,
	bucketKind: 'public' | 'private',
	fetcher: typeof fetch = globalThis.fetch
): Promise<T | null> {
	const bucket =
		bucketKind === 'private' ? getPrivateArtifactsBucket() : getPublicArtifactsBucket();
	if (!bucket) return null;
	const cleanSlug = sanitizeArtifactPath(slug);
	if (!cleanSlug || cleanSlug.includes('/')) return null;

	const obj = await readBucketObject(bucket, `projects/${cleanSlug}/manifest.json`, fetcher);
	if (!obj) return null;
	try {
		return JSON.parse(new TextDecoder().decode(obj.body)) as T;
	} catch {
		return null;
	}
}

export async function listProjectManifestSummaries(
	bucketKind: 'public' | 'private',
	fetcher: typeof fetch = globalThis.fetch
): Promise<ProjectManifestSummary[]> {
	const bucket =
		bucketKind === 'private' ? getPrivateArtifactsBucket() : getPublicArtifactsBucket();
	if (!bucket) return [];
	const names = await listBucketObjects(bucket, 'projects/', fetcher);
	const manifestNames = names.filter((n) => /^projects\/[^/]+\/manifest\.json$/.test(n));
	const summaries: ProjectManifestSummary[] = [];

	for (const name of manifestNames) {
		const slug = name.split('/')[1] ?? '';
		const manifest = await readProjectManifest<Partial<ProjectManifestSummary>>(
			slug,
			bucketKind,
			fetcher
		);
		if (!manifest || !manifest.title) continue;
		summaries.push({
			slug,
			title: manifest.title,
			eyebrow: manifest.eyebrow,
			subtitle: manifest.subtitle ?? '',
			status: manifest.status,
			tags: Array.isArray(manifest.tags) ? manifest.tags : [],
			updatedAt: manifest.updatedAt
		});
	}

	return summaries.sort((a, b) => a.title.localeCompare(b.title));
}

/**
 * Promote a project bundle by copying `projects/{slug}/*` from private -> public bucket.
 * Restricted exclusively to `APP_MODE=studio`.
 */
export async function promoteProjectArtifacts(
	slug: string,
	fetcher: typeof fetch = globalThis.fetch
): Promise<{ copied: number; sourceBucket: string; targetBucket: string }> {
	const src = getPrivateArtifactsBucket();
	const dst = getPublicArtifactsBucket();
	if (!src || !dst) {
		throw new Error(
			'Both PRIVATE_ARTIFACTS_BUCKET (studio mode) and PUBLIC_ARTIFACTS_BUCKET are required'
		);
	}
	const cleanSlug = sanitizeArtifactPath(slug);
	if (!cleanSlug || cleanSlug.includes('/')) {
		throw new Error('Invalid project slug');
	}
	const prefix = `projects/${cleanSlug}/`;
	const objects = await listBucketObjects(src, prefix, fetcher);
	if (objects.length === 0) {
		throw new Error(`No artifacts found under gs://${src}/${prefix}`);
	}

	let copied = 0;
	for (const objName of objects) {
		const copyUrl =
			`${GCS_API_BASE}/b/${encodeURIComponent(src)}/o/${encodeURIComponent(objName)}` +
			`/copyTo/b/${encodeURIComponent(dst)}/o/${encodeURIComponent(objName)}`;
		const res = await gcsFetch(copyUrl, { method: 'POST' }, fetcher);
		if (!res.ok) {
			throw new Error(`Failed copying ${objName} (${res.status})`);
		}
		copied += 1;
	}
	return { copied, sourceBucket: src, targetBucket: dst };
}

/**
 * Demote a project by deleting `projects/{slug}/*` from the public bucket (private stays intact).
 * Restricted exclusively to `APP_MODE=studio`.
 */
export async function demoteProjectArtifacts(
	slug: string,
	fetcher: typeof fetch = globalThis.fetch
): Promise<{ removed: number }> {
	if (getAppMode() !== 'studio') {
		throw new Error('Demoting artifacts is restricted to studio mode');
	}
	const dst = getPublicArtifactsBucket();
	if (!dst) return { removed: 0 };
	const cleanSlug = sanitizeArtifactPath(slug);
	if (!cleanSlug || cleanSlug.includes('/')) {
		throw new Error('Invalid project slug');
	}
	const objects = await listBucketObjects(dst, `projects/${cleanSlug}/`, fetcher);
	let removed = 0;
	for (const objName of objects) {
		const delUrl = `${GCS_API_BASE}/b/${encodeURIComponent(dst)}/o/${encodeURIComponent(objName)}`;
		const res = await gcsFetch(delUrl, { method: 'DELETE' }, fetcher);
		if (res.ok || res.status === 404) {
			removed += 1;
		}
	}
	return { removed };
}
