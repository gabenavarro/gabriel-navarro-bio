import type { PageServerLoad } from './$types';
import { getAllPostSummaries, getFeaturedPost } from '#lib/server/blogs.js';

export const load: PageServerLoad = async () => {
	const [allPosts, featuredPost] = await Promise.all([getAllPostSummaries(), getFeaturedPost()]);

	const selected = featuredPost
		? [featuredPost, ...allPosts.filter((p) => p.id !== featuredPost.id).slice(0, 2)]
		: allPosts.slice(0, 3);

	return {
		recentPosts: selected,
		totalPosts: allPosts.length
	};
};
