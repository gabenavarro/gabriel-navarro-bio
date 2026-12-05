import type { PageServerLoad } from './$types';
import { getAllPostSummaries } from '#lib/server/blogs.js';

const HOME_SELECTED_SLUGS = [
	'boltz-1x-a-comprehensive-guide-to-next-generation-protein-structure-prediction-using-boltzmann-inspired-deep-learning',
	'portello-making-global-assembly-more-effective-for-rare-disease-whole-genome-sequencing',
	'understanding-engram-a-new-memory-primitive-for-large-language-models'
];

export const load: PageServerLoad = async () => {
	const allPosts = await getAllPostSummaries();
	const bySlug = new Map(allPosts.map((p) => [p.slug, p]));
	const curated = HOME_SELECTED_SLUGS.map((slug) => bySlug.get(slug)).filter(
		(p): p is NonNullable<typeof p> => Boolean(p)
	);
	const curatedIds = new Set(curated.map((p) => p.id));
	const selected = [
		...curated,
		...allPosts.filter((p) => !curatedIds.has(p.id)).slice(0, Math.max(0, 3 - curated.length))
	].slice(0, 3);

	return {
		recentPosts: selected,
		totalPosts: allPosts.length
	};
};
