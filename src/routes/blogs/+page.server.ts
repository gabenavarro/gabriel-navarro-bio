import type { PageServerLoad } from './$types';
import { getAllPostSummaries } from '#lib/server/blogs.js';

export const load: PageServerLoad = async () => {
	const posts = await getAllPostSummaries();
	return { posts };
};
