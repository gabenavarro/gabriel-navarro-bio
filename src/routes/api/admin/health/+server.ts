import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	getAppMode,
	getPrivateArtifactsBucket,
	getPublicArtifactsBucket
} from '#lib/server/artifacts.js';
import { fetchServiceHealth } from '#lib/server/proxy.js';

export const prerender = false;

function parseUpstreamApis(raw: string): Array<[string, string]> {
	const trimmed = raw.trim();
	if (!trimmed) return [];
	if (trimmed.startsWith('{')) {
		try {
			const parsed: unknown = JSON.parse(trimmed);
			if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];
			return Object.entries(parsed as Record<string, unknown>).filter(
				(entry): entry is [string, string] =>
					Boolean(entry[0].trim()) && typeof entry[1] === 'string' && Boolean(entry[1].trim())
			);
		} catch {
			return [];
		}
	}
	return trimmed
		.split(',')
		.map((pair) => pair.trim())
		.filter(Boolean)
		.map((pair): [string, string] | null => {
			const eqIdx = pair.indexOf('=');
			if (eqIdx <= 0) return null;
			const slug = pair.slice(0, eqIdx).trim();
			const url = pair.slice(eqIdx + 1).trim();
			return slug && url ? [slug, url] : null;
		})
		.filter((entry): entry is [string, string] => entry !== null);
}

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.isVaultOwner) {
		return json(
			{ error: 'Owner authentication required.' },
			{ status: 401, headers: { 'Cache-Control': 'private, no-store, max-age=0' } }
		);
	}

	const entries = parseUpstreamApis(process.env.UPSTREAM_PROJECT_APIS ?? '');
	const healthResults = await Promise.all(
		entries.map(async ([slug, url]) => [slug, await fetchServiceHealth(slug, url)] as const)
	);
	const upstreams: Record<string, Awaited<ReturnType<typeof fetchServiceHealth>>> = {};
	for (const [slug, health] of healthResults) {
		upstreams[slug] = health;
	}

	return json(
		{
			status: 'ok',
			appMode: getAppMode(),
			buckets: {
				publicConfigured: Boolean(getPublicArtifactsBucket()),
				privateConfigured: Boolean(getPrivateArtifactsBucket())
			},
			upstreams
		},
		{
			headers: {
				'Cache-Control': 'private, no-store, max-age=0',
				'X-Robots-Tag': 'noindex, nofollow, noarchive',
				'Referrer-Policy': 'no-referrer'
			}
		}
	);
};
