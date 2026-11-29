import type { RequestHandler } from './$types';
import { getAllPosts } from '#lib/server/blogs.js';
import { buildSitemapXml } from '#lib/server/seo.js';

export const prerender = true;

export const GET: RequestHandler = async () => {
	const posts = await getAllPosts({ includeDisabled: false });
	const xml = buildSitemapXml(posts);
	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8'
		}
	});
};
