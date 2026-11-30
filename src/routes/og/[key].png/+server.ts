import { error } from '@sveltejs/kit';
import type { EntryGenerator, RequestHandler } from './$types';
import { getAllPostSummaries } from '#lib/server/blogs.js';
import { renderOgCardPng, type OgCardInput } from '#lib/server/og.js';

export const prerender = true;

const STATIC_OG_CARDS: Record<string, OgCardInput> = {
	home: {
		eyebrow: 'COMPUTATIONAL BIOLOGY · AI SYSTEMS',
		title: 'Gabriel Navarro, PhD',
		subtitle:
			'Head of Bioinformatics & ML building 2B–8B genome & protein foundation models and local-first scientific AI systems.',
		meta: 'FOUNDATION MODELS · PROTEOMICS · AGENTIC SYSTEMS'
	},
	cv: {
		eyebrow: 'CURRICULUM VITAE · SF BAY AREA',
		title: 'Gabriel Navarro, PhD — Executive CV',
		subtitle:
			'10+ yrs across Triplebar, Amyris, Hexagon Bio, Brightseed & Mondelez · 2B–8B Foundation Models · 3 Granted US Patents · 600+ Citations.',
		meta: 'HEAD OF BIOINFORMATICS & ML · PHD CHEMISTRY'
	},
	projects: {
		eyebrow: 'FLAGSHIP ARCHITECTURE & OPEN SOURCE',
		title: 'Mnemos & Scientific Systems Portfolio',
		subtitle:
			'Local-first knowledge graph (Qwen3.6, Memgraph, FSRS-6) plus 8 open-source GPU bioinformatics and multi-agent tools.',
		meta: 'QWEN3.6-35B-A3B · MEMGRAPH · FSRS-6 · 8 OSS REPOS'
	},
	blogs: {
		eyebrow: 'WRITING & RESEARCH NOTES',
		title: 'Blogs & Critical Paper Audits',
		subtitle:
			'Technical essays, foundation model dissections, and reproducible GPU bioinformatics guides.',
		meta: 'GENOMICS · PROTEIN DESIGN · AI SYSTEMS'
	}
};

export const entries: EntryGenerator = async () => {
	const posts = await getAllPostSummaries();
	return [
		{ key: 'home' },
		{ key: 'cv' },
		{ key: 'projects' },
		{ key: 'blogs' },
		...posts.map((post) => ({ key: `blog-${post.slug}` }))
	];
};

export const GET: RequestHandler = async ({ params }) => {
	let card: OgCardInput | undefined = STATIC_OG_CARDS[params.key];

	if (!card && params.key.startsWith('blog-')) {
		const slug = params.key.slice('blog-'.length);
		const posts = await getAllPostSummaries();
		const post = posts.find((p) => p.slug === slug);
		if (post) {
			const categoryLabel =
				post.category === 'paper-note'
					? 'PAPER NOTE'
					: post.category === 'essay'
						? 'ESSAY'
						: 'TECHNICAL GUIDE';
			const dateStr = new Date(post.date)
				.toLocaleDateString('en-US', {
					year: 'numeric',
					month: 'short',
					day: 'numeric',
					timeZone: 'UTC'
				})
				.toUpperCase();
			card = {
				eyebrow: `${categoryLabel} · GABRIEL NAVARRO, PHD`,
				title: post.title,
				subtitle: post.description,
				meta: `${dateStr} · ${post.readingTimeMinutes} MIN READ`
			};
		}
	}

	if (!card) {
		error(404, 'Open Graph card not found');
	}

	const png = await renderOgCardPng(card);
	return new Response(new Uint8Array(png), {
		headers: {
			'Content-Type': 'image/png',
			'Cache-Control': 'public, max-age=31536000, immutable'
		}
	});
};
