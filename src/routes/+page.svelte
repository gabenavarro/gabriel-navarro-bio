<script lang="ts">
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';
	import Card from '#lib/components/Card.svelte';
	import EditorialSpread from '#lib/components/editorial/EditorialSpread.svelte';
	import PlateFrame from '#lib/components/editorial/PlateFrame.svelte';
	import type { ScrollyStepMeta } from '#lib/components/editorial/scrolly.js';
	import ScrollySection from '#lib/components/editorial/ScrollySection.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import SubscribeCard from '#lib/components/SubscribeCard.svelte';
	import { ADVISORY_ENGAGEMENT } from '#lib/data/cv.js';
	import {
		GOOGLE_SCHOLAR_URL,
		HERO_CONTENT,
		PERSON_SAME_AS,
		SITE_DESCRIPTION,
		SITE_TITLE,
		SITE_URL
	} from '#lib/data/site.js';
	import type { PostStats } from '#lib/types/engagement.js';

	const PROOF_RAIL = [
		{ value: '10+ yrs', label: 'Biotech & AI R&D', href: '/cv#experience' },
		{ value: '2B–8B', label: 'Foundation Models', href: '/projects' },
		{ value: '3 Granted', label: 'US Patents', href: '/cv#patents' },
		{ value: '600+', label: 'Citations ↗', href: GOOGLE_SCHOLAR_URL, external: true }
	];

	function formatLedgerDate(iso: string): string {
		return new Date(iso)
			.toLocaleDateString('en-US', {
				year: 'numeric',
				month: 'short',
				day: 'numeric',
				timeZone: 'UTC'
			})
			.toUpperCase();
	}

	let { data }: PageProps = $props();
	let statsById: Record<string, PostStats> = $state({});
	let arcStepIndex = $state(0);

	const BENCH_TO_MODEL_STEPS: Array<
		ScrollyStepMeta & { image: string; alt: string; caption: string; plate: string }
	> = [
		{
			id: 'metabolomics',
			eyebrow: 'PHASE 01 · BRIGHTSEED',
			title: 'Grounding discovery in wet-lab chemistry',
			body: 'Starting from LC-MS/MS metabolomics and natural-products chemistry to build Forager AI — linking molecular spectra directly to validated bioactives.',
			image: '/images/home/arc-01-metabolomics.webp',
			alt: 'Scientific art rendering of the PDB 4IQR HNF4α nuclear receptor dimer in frosted alabaster and translucent sea-glass bio-teal bound to coral-rose DNA helices and chartreuse myristate ligands, layered with cyan square-pixel halftone and subtle LC-MS/MS peak bars on mineral basalt',
			caption: 'Brightseed · PDB 4IQR HNF4α Complex & LC-MS/MS',
			plate: 'PLATE 01 / 04'
		},
		{
			id: 'genomics',
			eyebrow: 'PHASE 02 · HEXAGON BIO',
			title: 'Mining fungal genomes at cloud scale',
			body: 'Operating production multi-omics pipelines and biosynthetic gene cluster discovery systems turning raw sequencing reads into therapeutic leads.',
			image: '/images/home/arc-02-genomics.webp',
			alt: 'Scientific art rendering of the PDB 7CPX LovB fungal polyketide synthase cryo-EM dimer in translucent bio-teal and frosted alabaster with coral-rose active-site ribbons and chartreuse NADPH cofactors, layered with cyan square-pixel halftone and subtle BGC track bars on mineral basalt',
			caption: 'Hexagon Bio · PDB 7CPX Fungal PKS & BGC Discovery',
			plate: 'PLATE 02 / 04'
		},
		{
			id: 'foundation-models',
			eyebrow: 'PHASE 03 · TRIPLEBAR',
			title: 'Closing the wet-lab loop with 2B–8B models',
			body: 'Training fungal genomic language models and pairing Boltz, ESM, and RFDiffusion protein design with directed-evolution screening cycles.',
			image: '/images/home/arc-03-foundation-models.webp',
			alt: 'Scientific art rendering of the PDB 6W41 SARS-CoV-2 RBD and CR3022 antibody Fab complex in frosted alabaster and translucent sea-glass bio-teal with coral and peach binding-interface side chains, layered with cyan square-pixel halftone on mineral basalt',
			caption: 'Triplebar · PDB 6W41 Antibody Interface & Foundation Models',
			plate: 'PLATE 03 / 04'
		},
		{
			id: 'local-systems',
			eyebrow: 'PHASE 04 · SYSTEMS & WRITING',
			title: 'Local-first scientific intelligence',
			body: 'Building air-gapped R&D tooling, GPU bioinformatics workflows, and reproducible benchmarks documented openly across essays and paper audits.',
			image: '/images/home/arc-04-local-systems.webp',
			alt: 'Scientific art rendering of the 12-node Mnemos knowledge graph as frosted sea-glass, coral, and alabaster volumetric clusters linked by glass filaments, paired with translucent FSRS-6 memory retention curves and cyan square-pixel halftone on mineral basalt',
			caption: 'Spotlight · Mnemos Knowledge Graph & FSRS-6',
			plate: 'PLATE 04 / 04'
		}
	];

	const homeJsonLd = [
		{
			'@context': 'https://schema.org',
			'@type': 'Person',
			name: 'Gabriel Navarro, PhD',
			jobTitle: 'Head of Bioinformatics and Machine Learning',
			description: SITE_DESCRIPTION,
			url: `${SITE_URL}/`,
			image: `${SITE_URL}${HERO_CONTENT.imageUrl}`,
			sameAs: PERSON_SAME_AS,
			alumniOf: [
				{ '@type': 'CollegeOrUniversity', name: 'University of California, San Diego' },
				{ '@type': 'CollegeOrUniversity', name: 'University of California, Santa Cruz' },
				{ '@type': 'CollegeOrUniversity', name: 'University of California, Berkeley' }
			],
			knowsAbout: [
				'Computational Biology',
				'Genomic Foundation Models',
				'Protein Design',
				'LC-MS/MS Metabolomics',
				'Agentic AI Systems'
			]
		},
		{
			'@context': 'https://schema.org',
			'@type': 'WebSite',
			name: SITE_TITLE,
			url: `${SITE_URL}/`,
			description: SITE_DESCRIPTION
		}
	];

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

<SeoHead
	title="Gabriel Navarro, PhD | Computational Biology & AI Systems"
	description={SITE_DESCRIPTION}
	canonicalPath="/"
	ogImagePath="/og/home.png"
	ogImageAlt="Gabriel Navarro, PhD: Computational Biology & AI Systems"
	jsonLd={homeJsonLd}
/>

<section class="hero-surface py-12 md:py-16">
	<div class="page-spacer-sm"></div>
	<div class="grid grid-cols-1 items-center gap-10 md:grid-cols-2 lg:gap-14">
		<div>
			<div class="hero-eyebrow-row">
				<div class="factory-label mb-0">{HERO_CONTENT.eyebrow}</div>
				<span class="status-pill-inline">
					<span class="status-dot" aria-hidden="true"></span>
					Bay Area · Open to advisory
				</span>
			</div>
			<p class="hero-lockup">Gabriel Navarro, PhD · Head of Bioinformatics &amp; ML</p>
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
			<div class="home-proof-rail" aria-label="Career proof points">
				{#each PROOF_RAIL as item (item.label)}
					<a
						href={item.href}
						target={item.external ? '_blank' : undefined}
						rel={item.external ? 'noopener noreferrer' : undefined}
						class="home-proof-cell"
					>
						<span class="home-proof-value">{item.value}</span>
						<span class="home-proof-label">{item.label}</span>
					</a>
				{/each}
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
					class="hero-visual-img hero-visual-img-light"
				/>
				<img
					src={HERO_CONTENT.imageDarkUrl}
					alt={HERO_CONTENT.imageAlt}
					width="896"
					height="1200"
					decoding="async"
					class="hero-visual-img hero-visual-img-dark"
				/>
			</div>
			<figcaption class="hero-visual-caption">{HERO_CONTENT.imageCaption}</figcaption>
		</figure>
	</div>
	<div class="page-spacer-sm"></div>
</section>

<!-- Living Hub Band 1: Selected Writing (Hairline Research Ledger) -->
<section class="home-band" aria-label="Selected writing">
	<div class="home-band-header">
		<div>
			<div class="factory-label">01 / SELECTED WRITING</div>
			<h2 class="home-band-title">Research notes &amp; technical essays</h2>
		</div>
		<a href="/blogs" class="home-band-link">All {data.totalPosts} posts →</a>
	</div>

	<div class="research-ledger">
		{#each data.recentPosts as post, i (post.id)}
			<a href={`/blogs/slug/${post.slug}`} class="research-row">
				<span class="research-row-index">{String(i + 1).padStart(2, '0')}</span>
				<div class="research-row-body">
					<h3 class="research-row-title">{post.title}</h3>
					<p class="research-row-desc">{post.description}</p>
				</div>
				<div class="research-row-meta">
					<span>{formatLedgerDate(post.date)}</span>
					<span>·</span>
					<span>{post.readingTimeMinutes} min</span>
					{#if statsById[post.id]?.likes}
						<span>· ♥ {statsById[post.id].likes}</span>
					{/if}
					<span aria-hidden="true">↗</span>
				</div>
			</a>
		{/each}
	</div>
</section>

<!-- Living Hub Band 1.5: From Bench to Model Scrollytelling (Contrast Plate) -->
<section class="home-band" aria-label="From bench to model">
	<div class="contrast-plate">
		<ScrollySection
			eyebrow="02 / CAREER ARC"
			title="From bench to model"
			ratio="40-60"
			steps={BENCH_TO_MODEL_STEPS}
			bind:activeIndex={arcStepIndex}
			trackProgress={true}
		>
			{#snippet visual(activeIdx: number)}
				<PlateFrame
					src={(BENCH_TO_MODEL_STEPS[activeIdx] ?? BENCH_TO_MODEL_STEPS[0]).image}
					alt={(BENCH_TO_MODEL_STEPS[activeIdx] ?? BENCH_TO_MODEL_STEPS[0]).alt}
					caption={(BENCH_TO_MODEL_STEPS[activeIdx] ?? BENCH_TO_MODEL_STEPS[0]).caption}
					plateLabel={(BENCH_TO_MODEL_STEPS[activeIdx] ?? BENCH_TO_MODEL_STEPS[0]).plate}
					aspect="4 / 3"
					width={960}
					height={720}
					zoomable={true}
				/>
			{/snippet}
		</ScrollySection>
	</div>
</section>

<!-- Living Hub Band 2: Focus & Craft -->
<section class="home-band" aria-label="Focus and current work">
	<div class="home-band-header">
		<div>
			<div class="factory-label">CURRENT FOCUS</div>
			<h2 class="home-band-title">What I’m building</h2>
		</div>
	</div>

	<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
		<Card href="/cv" interactive padding="lg">
			<div class="factory-label">BIOINFORMATICS &amp; FOUNDATION MODELS</div>
			<h3 class="factory-card-title">Genome LMs, Protein Design &amp; Metabolomics</h3>
			<p class="factory-card-description">
				Training 2B–8B genomic language models, applying Boltz and RFDiffusion to antibody triage,
				and running cloud multi-omics and LC-MS/MS platforms.
			</p>
			<div class="factory-card-meta">
				<span>TRIPLEBAR · AMYRIS · HEXAGON · BRIGHTSEED</span>
				<span class="factory-card-read" aria-hidden="true">↗</span>
			</div>
		</Card>

		<Card href="/projects" interactive padding="lg">
			<div class="factory-label">AI SYSTEMS &amp; LOCAL INFRASTRUCTURE</div>
			<h3 class="factory-card-title">Mnemos &amp; Open-Source Scientific Tooling</h3>
			<p class="factory-card-description">
				Air-gapped scientific literature intelligence and auditable knowledge graph for proprietary
				biotech R&amp;D (Qwen3.6-35B-A3B, Memgraph, Hermes MCP, FSRS-6), plus open-source GPU
				genomics and agent tools.
			</p>
			<div class="factory-card-meta">
				<span>FLAGSHIP: MNEMOS · 8 OPEN-SOURCE REPOS</span>
				<span class="factory-card-read" aria-hidden="true">↗</span>
			</div>
		</Card>
	</div>
</section>

<!-- Living Hub Band 3: Advisory, Leadership & Speaking -->
<section class="home-band" aria-label="Advisory and leadership">
	<EditorialSpread variant="asymmetric-65-35" hairline={true}>
		{#snippet primary()}
			<div class="factory-label">{ADVISORY_ENGAGEMENT.eyebrow}</div>
			<h2 class="home-band-title">{ADVISORY_ENGAGEMENT.title}</h2>
			<p class="home-advisory-desc">{ADVISORY_ENGAGEMENT.description}</p>
		{/snippet}
		{#snippet secondary()}
			<div class="flex h-full flex-col justify-center gap-3 md:items-end">
				<div class="home-advisory-actions">
					<a href={ADVISORY_ENGAGEMENT.emailHref} class="factory-btn factory-btn-primary">
						Get in touch →
					</a>
					<a href="/cv" class="factory-btn factory-btn-outline">Executive CV</a>
				</div>
				<p class="font-mono text-xs text-[var(--ink-muted)] md:text-right">
					San Francisco Bay Area · Global advisory &amp; invited talks
				</p>
			</div>
		{/snippet}
	</EditorialSpread>
</section>

<!-- Living Hub Band 4: Subscribe & RSS -->
<section class="home-band home-band-last" aria-label="Updates">
	<SubscribeCard />
</section>
