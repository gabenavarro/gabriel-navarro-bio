import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getConfiguredProviders } from '#lib/server/auth.js';
import { getEngagementStore } from '#lib/server/engagement-store.js';
import type { SessionResponse } from '#lib/types/engagement.js';

export const prerender = false;

export const GET: RequestHandler = ({ locals }) => {
	const store = getEngagementStore();
	const payload: SessionResponse = {
		user: locals.user,
		providers: getConfiguredProviders(),
		storageBackend: store.backend
	};
	return json(payload, {
		headers: {
			'Cache-Control': 'no-store'
		}
	});
};
