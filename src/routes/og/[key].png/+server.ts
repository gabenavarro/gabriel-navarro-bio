import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getEffectivePublicPostSummaries } from '#lib/server/blogs.js';
import { renderOgCardPng, type OgCardInput } from '#lib/server/og.js';

export const prerender = false;

const KEY_PATTERN = /^[a-z0-9-]{1,140}$/;
const OG_CACHE_MAX = 40;
const OG_CACHE_TTL_MS = 60 * 60_000;

const ogCache = new Map<string, { png: Uint8Array; expiresAt: number }>();

const STATIC_OG_CARDS: Record<string, OgCardInput> = {
	home: {
		eyebrow: 'COMPUTATIONAL BIOLOGY · AI SYSTEMS',
		title: 'Gabriel Navarro, PhD',
		subtitle:
			'Head of Bioinformatics & ML building 2B–8B genomic and protein foundation models and air-gapped scientific AI systems.',
		meta: 'FOUNDATION MODELS · PROTEOMICS · LOCAL AI'
	},
	cv: {
		eyebrow: 'CURRICULUM VITAE · SF BAY AREA',
		title: 'Gabriel Navarro, PhD: Executive CV',
		subtitle:
			'10+ yrs across Triplebar, Amyris, Hexagon Bio, Brightseed & Mondelez · 2B–8B Foundation Models · 3 Granted US Patents · 600+ Citations.',
		meta: 'HEAD OF BIOINFORMATICS & ML · PHD CHEMISTRY'
	},
	projects: {
		eyebrow: 'FLAGSHIP ARCHITECTURE & OPEN SOURCE',
		title: 'Mnemos & Scientific Systems',
		subtitle:
			'Air-gapped scientific literature intelligence (Qwen3.6, Memgraph, Hermes MCP, FSRS-6) plus 8 open-source GPU bioinformatics and agent tools.',
		meta: 'QWEN3.6-35B-A3B · MEMGRAPH · FSRS-6 · 8 OSS REPOS'
	},
	blogs: {
		eyebrow: 'WRITING & RESEARCH NOTES',
		title: 'Blogs & Critical Paper Audits',
		subtitle: 'Paper audits, engineering essays, and reproducible GPU bioinformatics guides.',
		meta: 'GENOMICS · PROTEIN DESIGN · LOCAL AI'
	}
};

function storeOgCache(key: string, png: Uint8Array): void {
	const now = Date.now();
	if (ogCache.size >= OG_CACHE_MAX) {
		for (const [k, v] of ogCache.entries()) {
			if (v.expiresAt <= now) ogCache.delete(k);
		}
		if (ogCache.size >= OG_CACHE_MAX) {
			const oldest = ogCache.keys().next().value;
			if (oldest !== undefined) ogCache.delete(oldest);
		}
	}
	ogCache.set(key, { png, expiresAt: now + OG_CACHE_TTL_MS });
}

export const GET: RequestHandler = async ({ params, setHeaders }) => {
	// Explicitly ignore locals.user so link unfurlers and slug guessers never extract private titles.
	const key = params.key;
	if (!KEY_PATTERN.test(key)) {
		setHeaders({ 'Cache-Control': 'no-store' });
		error(404, 'Open Graph card not found');
	}

	let card: OgCardInput | undefined = STATIC_OG_CARDS[key];

	if (!card && key.startsWith('blog-')) {
		const slug = key.slice('blog-'.length);
		const posts = await getEffectivePublicPostSummaries();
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
		setHeaders({ 'Cache-Control': 'no-store' });
		error(404, 'Open Graph card not found');
	}

	const cached = ogCache.get(key);
	if (cached && cached.expiresAt > Date.now()) {
		return new Response(new Uint8Array(cached.png), {
			headers: {
				'Content-Type': 'image/png',
				'Cache-Control': 'public, max-age=3600'
			}
		});
	}

	const png = await renderOgCardPng(card);
	storeOgCache(key, png);
	return new Response(new Uint8Array(png), {
		headers: {
			'Content-Type': 'image/png',
			'Cache-Control': 'public, max-age=3600'
		}
	});
};
