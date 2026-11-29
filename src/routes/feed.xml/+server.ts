import type { RequestHandler } from './$types';
import { getAllPosts } from '#lib/server/blogs.js';
import { buildRssFeed } from '#lib/server/rss.js';

export const prerender = true;

export const GET: RequestHandler = async () => {
	const posts = await getAllPosts({ includeDisabled: false });
	const body = buildRssFeed(posts);
	return new Response(body, {
		headers: {
			'Content-Type': 'application/rss+xml; charset=utf-8'
		}
	});
};
