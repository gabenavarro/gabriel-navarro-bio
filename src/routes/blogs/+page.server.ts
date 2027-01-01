import type { PageServerLoad } from './$types';
import { getEffectivePublicPostSummaries } from '#lib/server/blogs.js';

export const load: PageServerLoad = async () => {
	const posts = await getEffectivePublicPostSummaries();
	return { posts };
};
