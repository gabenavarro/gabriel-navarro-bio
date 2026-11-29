export const SITE_URL = 'https://gabriel.navarro.bio';
export const SITE_TITLE = 'Gabriel Navarro';
export const SITE_DESCRIPTION =
	'Posts on computational biology, foundation models, and infrastructure.';

export interface NavLink {
	label: string;
	href: string;
}

export const NAV_LINKS: NavLink[] = [
	{ label: 'Projects', href: '/projects' },
	{ label: 'Blogs', href: '/blogs' },
	{ label: 'CV', href: '/cv' }
];

export const SOCIAL_LINKS: NavLink[] = [
	{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/gcnavarro/' },
	{ label: 'GitHub', href: 'https://github.com/gabenavarro' },
	{ label: 'Email', href: 'mailto:gchinonavarro@gmail.com' }
];

export const HERO_CONTENT = {
	greeting: "Hi, I'm Gabriel Navarro, PhD",
	portraitUrl: 'https://storage.googleapis.com/gn-portfolio/images/portriat.png',
	portraitAlt: 'Gabriel Navarro',
	linkedinUrl: 'https://www.linkedin.com/in/gcnavarro/',
	paragraphs: [
		'I am a computational scientist who loves building tools that help biologists do amazing science.',
		'I spent the past decade bridging machine learning and biology by training genome language models, fine-tuning protein models for antibody design, and creating platforms that turned terabytes of messy omics data into actual discoveries.',
		"These days I'm all about creating scalable, cloud-native tools that make complex biology accessible. Whether that's through interactive dashboards, automated genomics workflows, or full-stack web apps. I geek out on making science faster and more intuitive, one pipeline at a time.",
		"Let's push the boundaries of research together!"
	]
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
