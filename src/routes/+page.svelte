<script lang="ts">
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';
	import BlogCard from '#lib/components/BlogCard.svelte';
	import Card from '#lib/components/Card.svelte';
	import SubscribeCard from '#lib/components/SubscribeCard.svelte';
	import { HERO_CONTENT, SITE_DESCRIPTION, SITE_URL } from '#lib/data/site.js';
	import type { PostStats } from '#lib/types/engagement.js';

	let { data }: PageProps = $props();
	let statsById: Record<string, PostStats> = $state({});

	onMount(() => {
		async function loadStats() {
			try {
				const resp = await fetch('/api/engagement/summary');
				if (resp.ok) {
					statsById = (await resp.json()) as Record<string, PostStats>;
				}
			} catch {
				// Graceful fallback when summary endpoint is unavailable
			}
		}
		void loadStats();
	});
</script>

<svelte:head>
	<title>Gabriel Navarro, PhD</title>
	<meta name="description" content={SITE_DESCRIPTION} />
	<link rel="canonical" href={SITE_URL} />
</svelte:head>

<section class="hero-surface py-12 md:py-20">
	<div class="page-spacer-md"></div>
	<div class="grid grid-cols-1 items-center gap-12 md:grid-cols-2">
		<div>
			<div class="factory-label">{HERO_CONTENT.eyebrow}</div>
			<h1 class="factory-title">{HERO_CONTENT.greeting}</h1>
			<div class="factory-sub">
				{#each HERO_CONTENT.paragraphs as paragraph, i (i)}
					<p>{paragraph}</p>
				{/each}
			</div>
			<div class="hero-cta-row">
				<a href={HERO_CONTENT.primaryCta.href} class="factory-btn factory-btn-primary">
					{HERO_CONTENT.primaryCta.label} →
				</a>
				<a href={HERO_CONTENT.secondaryCta.href} class="factory-btn factory-btn-outline">
					{HERO_CONTENT.secondaryCta.label}
				</a>
			</div>
		</div>

		<figure class="hero-visual-frame">
			<div class="hero-visual-media">
				<img
					src={HERO_CONTENT.imageUrl}
					alt={HERO_CONTENT.imageAlt}
					width="896"
					height="1200"
					fetchpriority="high"
					decoding="async"
					class="hero-visual-img"
				/>
			</div>
			<figcaption class="hero-visual-caption">{HERO_CONTENT.imageCaption}</figcaption>
		</figure>
	</div>
	<div class="page-spacer-md"></div>
</section>

<!-- Living Hub Band 1: Selected Writing -->
<section class="home-band" aria-label="Selected writing">
	<div class="home-band-header">
		<div>
			<div class="factory-label">SELECTED WRITING</div>
			<h2 class="home-band-title">Latest research notes &amp; essays</h2>
		</div>
		<a href="/blogs" class="home-band-link">All {data.totalPosts} posts →</a>
	</div>

	<div class="grid grid-cols-1 gap-6 md:grid-cols-3">
		{#each data.recentPosts as post, i (post.id)}
			<BlogCard index={data.totalPosts - i - 1} {post} stats={statsById[post.id]} />
		{/each}
	</div>
</section>

<!-- Living Hub Band 2: Focus & Craft -->
<section class="home-band" aria-label="Focus and current work">
	<div class="home-band-header">
		<div>
			<div class="factory-label">FOCUS &amp; CRAFT</div>
			<h2 class="home-band-title">What I’m building</h2>
		</div>
	</div>

	<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
		<Card href="/cv" interactive padding="lg">
			<div class="factory-label">BIOINFORMATICS &amp; FOUNDATION MODELS</div>
			<h3 class="factory-card-title">Genome LMs, Protein Design &amp; Discovery</h3>
			<p class="factory-card-description">
				Pre-training 2B–8B genomic foundation models, deploying Boltz and RFDiffusion for antibody
				screening, and building cloud-native multi-omics &amp; LC-MS/MS platforms.
			</p>
			<div class="factory-card-meta">
				<span>TRIPLEBAR · AMYRIS · HEXAGON · BRIGHTSEED</span>
				<span class="factory-card-read" aria-hidden="true">↗</span>
			</div>
		</Card>

		<Card href="/projects" interactive padding="lg">
			<div class="factory-label">AI SYSTEMS &amp; AGENTIC TOOLING</div>
			<h3 class="factory-card-title">
				Mnemos &amp; Multi-Model Workflows (Qwen · Gemini · Claude)
			</h3>
			<p class="factory-card-description">
				Flagship local-first knowledge graph and FSRS-6 spaced-repetition platform powered by
				Qwen3.6-35B-A3B and Hermes Agent MCP, alongside open-source GPU genomics &amp; agentic
				developer tools.
			</p>
			<div class="factory-card-meta">
				<span>FLAGSHIP: MNEMOS · 8 OPEN-SOURCE REPOS</span>
				<span class="factory-card-read" aria-hidden="true">↗</span>
			</div>
		</Card>
	</div>
</section>

<!-- Living Hub Band 3: Subscribe & RSS -->
<section class="home-band home-band-last" aria-label="Updates">
	<SubscribeCard />
</section>
