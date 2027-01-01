import type { PageServerLoad } from './$types';
import { getEffectivePublicPostSummaries } from '#lib/server/blogs.js';

const HOME_SELECTED_SLUGS = [
	'building-mnemos-air-gapped-literature-intelligence-on-local-qwen3-6-memgraph-and-fsrs-6',
	'from-72-hours-to-2-production-gpu-genomics-with-nvidia-parabricks-and-vertex-ai',
	'training-a-2b-fungal-genome-lm-and-closing-the-wet-lab-antibody-loop'
];

export const load: PageServerLoad = async () => {
	const allPosts = await getEffectivePublicPostSummaries();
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
