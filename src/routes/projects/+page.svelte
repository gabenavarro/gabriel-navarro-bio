<script lang="ts">
	import Card from '#lib/components/Card.svelte';
	import type { ScrollyStepMeta } from '#lib/components/editorial/scrolly.js';
	import ScrollySection from '#lib/components/editorial/ScrollySection.svelte';
	import MnemosExplorer from '#lib/components/projects/MnemosExplorer.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import {
		FLAGSHIP_PROJECT,
		OPEN_SOURCE_PROJECTS,
		type ProjectCategory
	} from '#lib/data/projects.js';
	import { SITE_URL } from '#lib/data/site.js';
	import { uiModalStore } from '#lib/stores/ui-modals.svelte.js';

	type CategoryTab = 'all' | ProjectCategory;

	let selectedCategory: CategoryTab = $state('all');
	let archSvgEl: SVGSVGElement | undefined = $state();
	let guideStepIndex = $state(0);

	const MNEMOS_GUIDE_STEPS: Array<
		ScrollyStepMeta & {
			nodeId: string;
			edgeId: string | null;
			cardType: 'all' | 'atomic' | 'edge_forward' | 'provenance' | 'neighborhood';
			summary: string;
		}
	> = [
		{
			id: 'ingest',
			eyebrow: '01 · INGEST & PARSE',
			title: 'Local multimodal capture without cloud egress',
			body: 'Confidential PDFs, decks, and audio enter through Hermes Agent, parse with Docling and Parakeet ASR, and stay strictly on host hardware.',
			nodeId: 'mnemos',
			edgeId: 'e-mnemos-qwen',
			cardType: 'all',
			summary: 'Active Focus: Mnemos -> Qwen3.6-35B-A3B extraction boundary'
		},
		{
			id: 'graph',
			eyebrow: '02 · KNOWLEDGE GRAPH',
			title: 'Typed entities and auditable edge rationales',
			body: 'Local Qwen3.6 extracts claims against a closed ontology into Memgraph, storing chunk provenance, confidence scores, and candidate edge proposals.',
			nodeId: 'mnemos',
			edgeId: 'e-mnemos-qwen',
			cardType: 'edge_forward',
			summary: 'Active Focus: Forward-edge mechanistic claims'
		},
		{
			id: 'provenance',
			eyebrow: '03 · PROVENANCE',
			title: 'Every claim anchored to source chunk IDs',
			body: 'SQLite WAL and FTS5 maintain exact chunk lookups so reviewers can trace any node or edge directly back to the underlying paper passage.',
			nodeId: 'mnemos',
			edgeId: null,
			cardType: 'provenance',
			summary: 'Active Focus: Provenance-backed verification cards'
		},
		{
			id: 'fsrs',
			eyebrow: '04 · RECALL LOOP',
			title: 'FSRS-6 spaced repetition compiled from the graph',
			body: 'Five card types schedule long-term retention across atomic concepts, directed edges, provenance audits, and 1-hop neighborhood subgraphs.',
			nodeId: 'mnemos',
			edgeId: null,
			cardType: 'neighborhood',
			summary: 'Active Focus: Neighborhood synthesis cards in the FSRS-6 sandbox'
		}
	];
	const activeGuideStep = $derived(MNEMOS_GUIDE_STEPS[guideStepIndex] ?? MNEMOS_GUIDE_STEPS[0]);

	const visibleRepos = $derived(
		selectedCategory === 'all'
			? OPEN_SOURCE_PROJECTS
			: OPEN_SOURCE_PROJECTS.filter((p) => p.category === selectedCategory)
	);

	const aiCount = $derived(OPEN_SOURCE_PROJECTS.filter((p) => p.category === 'ai-systems').length);
	const compBioCount = $derived(
		OPEN_SOURCE_PROJECTS.filter((p) => p.category === 'comp-bio').length
	);

	function inspectArchSvg() {
		if (!archSvgEl) return;
		uiModalStore.openLightbox(
			[
				{
					kind: 'svg',
					svgHtml: archSvgEl.outerHTML,
					alt: 'Mnemos Air-Gapped Pipeline Architecture',
					caption:
						'Hermes Agent -> Docling + Local vLLM (Qwen3.6) -> Memgraph + SQLite WAL/FSRS-6 -> SvelteKit UI'
				}
			],
			0
		);
	}

	const projectsDescription =
		'Mnemos (air-gapped, auditable scientific literature intelligence on local Qwen3.6-35B-A3B, Memgraph, Hermes Agent MCP, and FSRS-6) plus 8 open-source GPU genomics and agent tooling repos.';

	const projectsJsonLd = {
		'@context': 'https://schema.org',
		'@type': 'CollectionPage',
		name: 'Projects | Gabriel Navarro, PhD',
		url: `${SITE_URL}/projects`,
		description: projectsDescription,
		mainEntity: [
			{
				'@type': 'SoftwareApplication',
				name: FLAGSHIP_PROJECT.title,
				applicationCategory: 'Scientific Literature Intelligence & Knowledge Graph',
				operatingSystem: 'Linux',
				description: FLAGSHIP_PROJECT.subtitle,
				author: { '@type': 'Person', name: 'Gabriel Navarro, PhD' }
			},
			...OPEN_SOURCE_PROJECTS.map((repo) => ({
				'@type': 'SoftwareSourceCode',
				name: repo.name,
				codeRepository: repo.repoUrl,
				programmingLanguage: repo.tech[0] ?? 'Python',
				description: repo.description
			}))
		]
	};
</script>

<SeoHead
	title="Projects | Gabriel Navarro, PhD"
	description={projectsDescription}
	canonicalPath="/projects"
	ogImagePath="/og/projects.png"
	jsonLd={projectsJsonLd}
/>

<div>
	<div class="page-spacer-md"></div>

	<!-- Flagship Hero Header -->
	<section class="projects-flagship">
		<div class="projects-flagship-top">
			<div>
				<div class="factory-label">{FLAGSHIP_PROJECT.eyebrow}</div>
				<h1 class="factory-title factory-title-tight-bottom">{FLAGSHIP_PROJECT.title}</h1>
				<p class="projects-subtitle">{FLAGSHIP_PROJECT.subtitle}</p>
			</div>

			<div class="projects-flagship-actions">
				<span class="cv-status-badge" data-status="pending">{FLAGSHIP_PROJECT.status}</span>
				<a href="#explorer" class="factory-btn factory-btn-primary">INSPECT LIVE GRAPH ↓</a>
			</div>
		</div>

		<p class="projects-lead">{FLAGSHIP_PROJECT.description}</p>

		<div class="projects-tech-row">
			{#each FLAGSHIP_PROJECT.tech as tech (tech)}
				<span class="blog-card-tag">{tech}</span>
			{/each}
		</div>

		<div class="projects-kpi-grid">
			{#each FLAGSHIP_PROJECT.metrics as metric (metric.label)}
				<div class="projects-kpi-card">
					<div class="projects-kpi-label">{metric.label}</div>
					<div class="projects-kpi-value">{metric.value}</div>
					<div class="projects-kpi-note">{metric.note}</div>
				</div>
			{/each}
		</div>
	</section>

	<!-- Instrument Bay: Contrast Plate wrapping Architecture, Guided Tour & Live Explorer -->
	<section class="contrast-plate my-8" aria-label="Mnemos instrument bay">
		<div class="projects-arch-panel mt-0" aria-label="Mnemos architecture diagram">
			<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
				<div class="factory-label mb-0">SYSTEM ARCHITECTURE · AIR-GAPPED PIPELINE</div>
				<button type="button" class="share-btn min-h-9" onclick={inspectArchSvg}>
					Inspect diagram ⤢
				</button>
			</div>
			<svg
				bind:this={archSvgEl}
				viewBox="0 0 900 200"
				class="projects-arch-svg"
				role="img"
				aria-label="Mnemos air-gapped pipeline processing confidential PDFs via Hermes Agent, Docling, Parakeet ASR, local Qwen3.6 vLLM extraction, Memgraph, and SQLite FSRS-6 into SvelteKit"
			>
				<title>Mnemos Air-Gapped Pipeline Architecture</title>
				<defs>
					<marker
						id="proj-arrow"
						viewBox="0 0 10 10"
						refX="8"
						refY="5"
						markerWidth="6"
						markerHeight="6"
						orient="auto"
					>
						<path d="M 0 1 L 10 5 L 0 9 z" class="arch-arrow-head" />
					</marker>
				</defs>

				<rect x="12" y="34" width="154" height="118" rx="8" class="arch-box" />
				<text x="89" y="66" text-anchor="middle" class="arch-title">Hermes Agent</text>
				<text x="89" y="88" text-anchor="middle" class="arch-meta">PDFs · Audio · URLs</text>
				<text x="89" y="108" text-anchor="middle" class="arch-accent">kb-ingest · kb-audit</text>
				<text x="89" y="128" text-anchor="middle" class="arch-meta">MCP Tool Server</text>

				<line x1="166" y1="93" x2="196" y2="93" class="arch-line" marker-end="url(#proj-arrow)" />

				<rect x="202" y="34" width="194" height="118" rx="8" class="arch-box arch-box-accent" />
				<text x="299" y="66" text-anchor="middle" class="arch-title">Docling + Local vLLM</text>
				<text x="299" y="88" text-anchor="middle" class="arch-accent">Qwen3.6-35B-A3B-FP8</text>
				<text x="299" y="108" text-anchor="middle" class="arch-meta">Parakeet ASR · 131K Ctx</text>
				<text x="299" y="128" text-anchor="middle" class="arch-meta">
					Entities + Edge Rationale
				</text>

				<line x1="396" y1="93" x2="426" y2="93" class="arch-line" marker-end="url(#proj-arrow)" />

				<rect x="432" y="34" width="212" height="118" rx="8" class="arch-box" />
				<text x="538" y="66" text-anchor="middle" class="arch-title">Memgraph + SQLite</text>
				<text x="538" y="88" text-anchor="middle" class="arch-meta">
					6 Node Types · Hybrid Ontology
				</text>
				<text x="538" y="108" text-anchor="middle" class="arch-accent">WAL Sidecar + FTS5</text>
				<text x="538" y="128" text-anchor="middle" class="arch-meta">5-Type Card Compiler</text>

				<line x1="644" y1="93" x2="674" y2="93" class="arch-line" marker-end="url(#proj-arrow)" />

				<rect x="680" y="34" width="208" height="118" rx="8" class="arch-box" />
				<text x="784" y="66" text-anchor="middle" class="arch-title">SvelteKit Review UI</text>
				<text x="784" y="88" text-anchor="middle" class="arch-accent">FSRS-6 · 4-Grade Loop</text>
				<text x="784" y="108" text-anchor="middle" class="arch-meta">Cytoscape 1-Hop Subgraph</text>
				<text x="784" y="128" text-anchor="middle" class="arch-meta">
					/decks · /audit · Overrides
				</text>
			</svg>
		</div>

		<!-- Guided Walkthrough -->
		<div class="cv-section my-10" aria-label="Guided tour of Mnemos">
			<ScrollySection
				eyebrow="GUIDED TOUR"
				title="How an air-gapped claim flows"
				ratio="40-60"
				steps={MNEMOS_GUIDE_STEPS}
				bind:activeIndex={guideStepIndex}
			>
				{#snippet visual(idx: number)}
					<div class="p-4">
						<div class="factory-label">
							{(MNEMOS_GUIDE_STEPS[idx] ?? MNEMOS_GUIDE_STEPS[0]).eyebrow}
						</div>
						<div class="my-3 grid grid-cols-4 gap-2" aria-hidden="true">
							{#each MNEMOS_GUIDE_STEPS as stage, sIdx (stage.id)}
								<div
									class={[
										'rounded border px-2 py-2.5 text-center font-mono text-[10px] font-medium transition-colors',
										sIdx === idx
											? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
											: 'border-[var(--border-hairline)] bg-[var(--surface-sunken)] text-[var(--ink-muted)]'
									]}
								>
									0{sIdx + 1}
								</div>
							{/each}
						</div>
						<h3 class="mt-2 font-serif text-xl font-medium text-[var(--ink-primary)]">
							{(MNEMOS_GUIDE_STEPS[idx] ?? MNEMOS_GUIDE_STEPS[0]).title}
						</h3>
						<p class="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
							{(MNEMOS_GUIDE_STEPS[idx] ?? MNEMOS_GUIDE_STEPS[0]).summary}
						</p>
						<div
							class="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3"
						>
							<span class="cv-status-badge">STEP {String(idx + 1).padStart(2, '0')} / 04</span>
							<a href="#explorer" class="home-band-link">Inspect in live graph ↓</a>
						</div>
					</div>
				{/snippet}
			</ScrollySection>
		</div>

		<!-- Interactive Explorer -->
		<div id="explorer" class="cv-section">
			<MnemosExplorer
				guidedNodeId={activeGuideStep.nodeId}
				guidedEdgeId={activeGuideStep.edgeId}
				guidedCardType={activeGuideStep.cardType}
			/>
		</div>
	</section>

	<!-- Architectural Pillars -->
	<section class="projects-pillars">
		<h2 class="factory-label">SYSTEM GUARANTEES &amp; ARCHITECTURE</h2>
		<div class="grid grid-cols-1 gap-6 md:grid-cols-3">
			{#each FLAGSHIP_PROJECT.pillars as pillar (pillar.eyebrow)}
				<Card padding="md">
					<div class="factory-label">{pillar.eyebrow}</div>
					<h3 class="factory-card-title">{pillar.title}</h3>
					<p class="factory-card-description">{pillar.summary}</p>
				</Card>
			{/each}
		</div>
	</section>

	<!-- Compact More Open-Source Work Strip -->
	<section id="open-source" class="projects-oss-section cv-section">
		<div class="projects-oss-header">
			<div>
				<div class="factory-label">OPEN-SOURCE REPOSITORIES</div>
				<h2 class="home-band-title">Tools &amp; Genomics Pipelines</h2>
			</div>

			<div
				class="tag-chip-row chip-scroll-row"
				role="group"
				aria-label="Filter open-source repositories"
			>
				<button
					type="button"
					class={['tag-chip min-h-10 shrink-0', { active: selectedCategory === 'all' }]}
					aria-pressed={selectedCategory === 'all'}
					onclick={() => (selectedCategory = 'all')}
				>
					ALL ({OPEN_SOURCE_PROJECTS.length})
				</button>
				<button
					type="button"
					class={['tag-chip min-h-10 shrink-0', { active: selectedCategory === 'comp-bio' }]}
					aria-pressed={selectedCategory === 'comp-bio'}
					onclick={() => (selectedCategory = 'comp-bio')}
				>
					COMP BIO &amp; GPU ({compBioCount})
				</button>
				<button
					type="button"
					class={['tag-chip min-h-10 shrink-0', { active: selectedCategory === 'ai-systems' }]}
					aria-pressed={selectedCategory === 'ai-systems'}
					onclick={() => (selectedCategory = 'ai-systems')}
				>
					AI SYSTEMS &amp; AGENTS ({aiCount})
				</button>
			</div>
		</div>

		<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
			{#each visibleRepos as repo (repo.id)}
				<Card href={repo.repoUrl} target="_blank" interactive padding="md">
					<div class="cv-record-meta">
						<span class="factory-label projects-card-eyebrow">
							{repo.category === 'ai-systems' ? 'AI SYSTEMS' : 'COMPUTATIONAL BIOLOGY'}
						</span>
						<span class="cv-status-badge" data-status="published">{repo.status}</span>
					</div>
					<h3 class="factory-card-title">{repo.name}</h3>
					<p class="projects-repo-tagline">{repo.tagline}</p>
					<p class="factory-card-description">{repo.description}</p>
					<div class="blog-card-tags">
						{#each repo.tech as tag (tag)}
							<span class="blog-card-tag">{tag}</span>
						{/each}
					</div>
					<div class="factory-card-meta">
						<span>{repo.highlights[0]}</span>
						<span class="factory-card-read" aria-hidden="true">↗</span>
					</div>
				</Card>
			{/each}
		</div>
	</section>
</div>
