import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	getAppMode,
	getPrivateArtifactsBucket,
	getPublicArtifactsBucket
} from '#lib/server/artifacts.js';
import { fetchServiceHealth } from '#lib/server/proxy.js';

export const prerender = false;

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.isVaultOwner) {
		return json(
			{ error: 'Owner authentication required.' },
			{ status: 401, headers: { 'Cache-Control': 'private, no-store, max-age=0' } }
		);
	}

	const mathUrl = (process.env.MATH_FUN_API_URL ?? '').trim();
	const sfUrl = (process.env.SHINING_FORCE_API_URL ?? '').trim();
	const [mathHealth, sfHealth] = await Promise.all([
		fetchServiceHealth('math-fun', mathUrl),
		fetchServiceHealth('shining-force', sfUrl)
	]);

	return json(
		{
			status: 'ok',
			appMode: getAppMode(),
			buckets: {
				publicConfigured: Boolean(getPublicArtifactsBucket()),
				privateConfigured: Boolean(getPrivateArtifactsBucket())
			},
			upstreams: {
				mathFun: mathHealth,
				shiningForce: sfHealth
			}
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
