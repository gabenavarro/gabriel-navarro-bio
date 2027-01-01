import type { RequestHandler } from './$types';
import { getEffectivePublicPosts } from '#lib/server/blogs.js';
import { buildRssFeed } from '#lib/server/rss.js';

export const prerender = false;

export const GET: RequestHandler = async () => {
	// Explicitly ignore locals.user so private/draft bodies never appear in feed.xml.
	const posts = await getEffectivePublicPosts();
	const body = buildRssFeed(posts);
	return new Response(body, {
		headers: {
			'Content-Type': 'application/rss+xml; charset=utf-8',
			'Cache-Control': 'public, max-age=300, stale-while-revalidate=60'
		}
	});
};
