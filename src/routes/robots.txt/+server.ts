import type { RequestHandler } from './$types';
import { buildRobotsTxt, isRobotsDisallowAll } from '#lib/server/seo.js';

export const prerender = false;

export const GET: RequestHandler = () => {
	const disallowAll = isRobotsDisallowAll();
	return new Response(buildRobotsTxt({ disallowAll }), {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': disallowAll ? 'no-store' : 'public, max-age=3600'
		}
	});
};
