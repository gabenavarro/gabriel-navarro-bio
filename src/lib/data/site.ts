export const SITE_URL = 'https://gabriel.navarro.bio';
export const SITE_TITLE = 'Gabriel Navarro';
export const SITE_DESCRIPTION =
	'Technical writing on computational biology, genomic foundation models, local-first AI systems, and scientific software.';

export interface NavLink {
	label: string;
	href: string;
}

export const NAV_LINKS: NavLink[] = [
	{ label: 'Projects', href: '/projects' },
	{ label: 'Blogs', href: '/blogs' },
	{ label: 'CV', href: '/cv' }
];

export const GOOGLE_SCHOLAR_URL = 'https://scholar.google.com/citations?user=ftHQZfwAAAAJ&hl=en';

export const PERSON_SAME_AS: string[] = [
	'https://www.linkedin.com/in/gcnavarro/',
	'https://github.com/gabenavarro',
	GOOGLE_SCHOLAR_URL
];

export const SOCIAL_LINKS: NavLink[] = [
	{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/gcnavarro/' },
	{ label: 'GitHub', href: 'https://github.com/gabenavarro' },
	{ label: 'Google Scholar', href: GOOGLE_SCHOLAR_URL },
	{ label: 'Email', href: 'mailto:gchinonavarro@gmail.com' }
];

export const HERO_CONTENT = {
	eyebrow: 'COMPUTATIONAL BIOLOGY · AI SYSTEMS',
	greeting: "Hi, I'm Gabriel Navarro, PhD",
	imageUrl: '/images/hero/hero-centerpiece.webp',
	imageAlt:
		'Editorial studio still life of an anodized black compute heatsink, an etched quartz microfluidic sequencing wafer, and a borosilicate pipette with a warm amber droplet on travertine limestone',
	imageCaption: 'FIG. 01 · COMPUTE · MICROFLUIDICS · BIOACTIVE DISCOVERY',
	paragraphs: [
		'I lead bioinformatics and machine learning teams in biotech R&D, trained first as a natural products chemist before moving into large-scale modeling.',
		'Over the past decade, my teams have pre-trained 2B–8B genomic language models, adapted Boltz and RFDiffusion for antibody triage, and built cloud multi-omics and LC-MS/MS platforms behind validated molecules and three granted US patents.',
		'Outside production strain and biologics programs, I build air-gapped scientific software: local Qwen models over vLLM, Memgraph literature graphs, and GPU genomics pipelines that keep sensitive R&D reading off third-party clouds.'
	],
	primaryCta: { label: 'View CV', href: '/cv' },
	secondaryCta: { label: 'Read Writing', href: '/blogs' }
} as const;

const CATEGORY_TAG_TO_CLASS: Record<string, string> = {
	omics: 'cat-omics',
	genomics: 'cat-omics',
	bioinformatics: 'cat-omics',
	ml: 'cat-ml',
	'machine-learning': 'cat-ml',
	'machine learning': 'cat-ml',
	ai: 'cat-ml',
	infrastructure: 'cat-infra',
	infra: 'cat-infra',
	docker: 'cat-infra',
	devops: 'cat-infra',
	visualization: 'cat-viz',
	viz: 'cat-viz',
	ui: 'cat-viz'
};

/**
 * Map a tag to its CSS category class. Falls back to 'cat-neutral' for unknowns.
 */
export function categoryClass(tag: string): string {
	return CATEGORY_TAG_TO_CLASS[tag.toLowerCase().trim()] ?? 'cat-neutral';
}
