import type { RequestHandler } from './$types';
import { buildRobotsTxt } from '#lib/server/seo.js';

export const prerender = true;

export const GET: RequestHandler = () => {
	return new Response(buildRobotsTxt(), {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8'
		}
	});
};
