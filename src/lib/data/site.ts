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
	greeting: 'Foundation models for biology, and air-gapped systems for R&D.',
	imageUrl: '/images/hero/hero-centerpiece.webp',
	imageDarkUrl: '/images/hero/hero-centerpiece-dark.webp',
	imageAlt:
		'Scientific art rendering of the PDB 1N8Z HER2 and Herceptin Fab complex in translucent frosted alabaster and sea-glass bio-teal with coral and peach binding-interface CDR loops, layered over a graduated cyan square-pixel halftone field',
	imageCaption: 'FIG. 01 · PDB 1N8Z · HER2–FAB COMPLEX · COMPUTATIONAL BIOLOGY',
	paragraphs: [
		'Gabriel Navarro, PhD leads bioinformatics and machine learning teams in biotech R&D, combining roots in natural products chemistry with production 2B–8B genomic language models, Boltz and RFDiffusion antibody triage, and cloud multi-omics behind validated molecules and three granted US patents.',
		'Outside biologics and strain programs, I build air-gapped scientific software: local Qwen models over vLLM, Memgraph literature graphs, and GPU genomics pipelines that keep sensitive R&D reading off third-party clouds.'
	],
	primaryCta: { label: 'View CV', href: '/cv' },
	secondaryCta: { label: 'Read writing', href: '/blogs' }
} as const;
