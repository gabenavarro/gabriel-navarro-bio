<script lang="ts">
	import EditorialSpread from '#lib/components/editorial/EditorialSpread.svelte';
	import MarginNote from '#lib/components/editorial/MarginNote.svelte';
	import PlateFrame from '#lib/components/editorial/PlateFrame.svelte';
	import ScrollySection from '#lib/components/editorial/ScrollySection.svelte';
	import ComparisonWipe from '#lib/components/projects/ComparisonWipe.svelte';
	import InteractiveMetricTable from '#lib/components/projects/InteractiveMetricTable.svelte';
	import SpriteRelighter from '#lib/components/projects/SpriteRelighter.svelte';
	import {
		projectMediaUrl,
		type ProjectManifestV1,
		type ProjectMediaItem,
		type ProjectProseSection,
		type ProjectScrollySection,
		type ProjectScrollyStep
	} from '#lib/types/project-manifest.js';

	interface Props {
		manifest: ProjectManifestV1;
	}

	let { manifest }: Props = $props();

	let activeSteps = $state<Record<string, number>>({});

	function getActiveStep(section: ProjectScrollySection, idx: number): ProjectScrollyStep {
		return section.steps[idx] ?? section.steps[0];
	}

	function getStepMedia(section: ProjectScrollySection, idx: number): ProjectMediaItem | null {
		const step = getActiveStep(section, idx);
		return step.media ?? section.steps.find((s) => s.media)?.media ?? null;
	}
</script>

{#snippet mediaPlate(slug: string, media: ProjectMediaItem, eager = false)}
	<PlateFrame
		src={projectMediaUrl(slug, media.file)}
		alt={media.alt}
		caption={media.caption}
		plateLabel={media.plateLabel}
		loading={eager ? 'eager' : 'lazy'}
		fetchpriority={eager ? 'high' : 'auto'}
		zoomable={true}
	/>
{/snippet}

{#snippet proseCopy(section: ProjectProseSection)}
	{#if section.eyebrow}
		<div class="factory-label">{section.eyebrow}</div>
	{/if}
	<h2 class="home-band-title">{section.title}</h2>
	{#if section.summary}
		<p class="mt-2 text-base text-[var(--ink-secondary)]">{section.summary}</p>
	{/if}
	<div class="editorial-content mt-4 space-y-4 text-[var(--ink-secondary)]">
		{#each section.paragraphs as paragraph, pIdx (pIdx)}
			<p class="leading-relaxed">{paragraph}</p>
		{/each}
	</div>
	{#if section.note}
		<MarginNote label={section.note.label ?? 'NOTE'}>
			<p class="mb-0">{section.note.text}</p>
		</MarginNote>
	{/if}
{/snippet}

{#snippet heroBlock(heroMedia: ProjectMediaItem)}
	<EditorialSpread variant="magazine-50-50">
		{#snippet primary()}
			{#if manifest.eyebrow}
				<div class="factory-label">{manifest.eyebrow}</div>
			{/if}
			<h1 class="factory-title factory-title-tight-bottom">{manifest.title}</h1>
			<p class="mt-3 max-w-[65ch] text-base leading-relaxed text-[var(--ink-secondary)]">
				{manifest.subtitle}
			</p>
			<div class="mt-4 flex flex-wrap items-center gap-2">
				{#if manifest.status}
					<span class="cv-status-badge">{manifest.status}</span>
				{/if}
				{#each manifest.tags ?? [] as tag (tag)}
					<span class="blog-card-tag">{tag}</span>
				{/each}
			</div>
		{/snippet}
		{#snippet secondary()}
			{@render mediaPlate(manifest.slug, heroMedia, true)}
		{/snippet}
	</EditorialSpread>
{/snippet}

{#snippet proseWithMediaBlock(section: ProjectProseSection, media: ProjectMediaItem)}
	<EditorialSpread variant="asymmetric-65-35" stickySecondary={true}>
		{#snippet primary()}
			{@render proseCopy(section)}
		{/snippet}
		{#snippet secondary()}
			{@render mediaPlate(manifest.slug, media, false)}
		{/snippet}
	</EditorialSpread>
{/snippet}

{#snippet scrollyVisual(section: ProjectScrollySection, idx: number)}
	{#if getStepMedia(section, idx) !== null}
		<PlateFrame
			src={projectMediaUrl(manifest.slug, getStepMedia(section, idx)!.file)}
			alt={getStepMedia(section, idx)!.alt}
			caption={getStepMedia(section, idx)!.caption}
			plateLabel={getStepMedia(section, idx)!.plateLabel}
			zoomable={true}
		/>
	{:else}
		<div class="p-4">
			<div class="factory-label">{getActiveStep(section, idx).eyebrow ?? 'DETAIL'}</div>
			<h3 class="mt-1 font-serif text-xl font-semibold text-[var(--ink-primary)]">
				{getActiveStep(section, idx).title}
			</h3>
			<p class="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
				{getActiveStep(section, idx).body}
			</p>
		</div>
	{/if}
{/snippet}

<article class="case-study-root">
	<header class="case-study-hero">
		{#if manifest.heroMedia}
			{@render heroBlock(manifest.heroMedia)}
		{:else}
			{#if manifest.eyebrow}
				<div class="factory-label">{manifest.eyebrow}</div>
			{/if}
			<h1 class="factory-title factory-title-tight-bottom">{manifest.title}</h1>
			<p class="mt-3 max-w-[65ch] text-base leading-relaxed text-[var(--ink-secondary)]">
				{manifest.subtitle}
			</p>
			<div class="mt-4 flex flex-wrap items-center gap-2">
				{#if manifest.status}
					<span class="cv-status-badge">{manifest.status}</span>
				{/if}
				{#each manifest.tags ?? [] as tag (tag)}
					<span class="blog-card-tag">{tag}</span>
				{/each}
			</div>
		{/if}

		{#if manifest.metrics && manifest.metrics.length > 0}
			<div class="case-study-metrics">
				{#each manifest.metrics as metric (metric.label)}
					<div class="case-study-metric-card">
						<div class="case-study-metric-value">{metric.value}</div>
						<div class="case-study-metric-label">{metric.label}</div>
						{#if metric.note}
							<div class="case-study-metric-note">{metric.note}</div>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	</header>

	{#each manifest.sections as section (section.id)}
		<section
			id={section.id}
			class={['case-study-section', { 'contrast-plate my-8': section.inverted }]}
		>
			{#if section.kind === 'prose'}
				{#if section.media}
					{@render proseWithMediaBlock(section, section.media)}
				{:else}
					<div class="editorial-content">
						{@render proseCopy(section)}
					</div>
				{/if}
			{:else if section.kind === 'gallery'}
				{#if section.eyebrow}
					<div class="factory-label">{section.eyebrow}</div>
				{/if}
				<h2 class="home-band-title">{section.title}</h2>
				{#if section.summary}
					<p class="mt-2 max-w-[68ch] text-sm text-[var(--ink-secondary)]">{section.summary}</p>
				{/if}
				<div class="case-study-gallery mt-6">
					{#each section.items as item (item.file)}
						{@render mediaPlate(manifest.slug, item, false)}
					{/each}
				</div>
			{:else if section.kind === 'scrolly'}
				<ScrollySection
					eyebrow={section.eyebrow}
					title={section.title}
					ratio={section.ratio ?? '40-60'}
					steps={section.steps}
					activeIndex={activeSteps[section.id] ?? 0}
					onStepChange={(idx: number) => {
						activeSteps[section.id] = idx;
					}}
				>
					{#snippet visual(idx: number)}
						{@render scrollyVisual(section, idx)}
					{/snippet}
				</ScrollySection>
			{:else if section.kind === 'comparison'}
				{#if section.eyebrow}
					<div class="factory-label">{section.eyebrow}</div>
				{/if}
				<h2 class="home-band-title">{section.title}</h2>
				{#if section.summary}
					<p class="mt-2 max-w-[68ch] text-sm text-[var(--ink-secondary)]">{section.summary}</p>
				{/if}
				<div class="mt-5">
					<ComparisonWipe
						beforeSrc={projectMediaUrl(manifest.slug, section.before.file)}
						beforeAlt={section.before.alt}
						beforeLabel={section.before.caption ?? 'BEFORE'}
						afterSrc={projectMediaUrl(manifest.slug, section.after.file)}
						afterAlt={section.after.alt}
						afterLabel={section.after.caption ?? 'AFTER'}
					/>
				</div>
			{:else if section.kind === 'table'}
				{#if section.eyebrow}
					<div class="factory-label">{section.eyebrow}</div>
				{/if}
				<h2 class="home-band-title">{section.title}</h2>
				{#if section.summary}
					<p class="mt-2 max-w-[68ch] text-sm text-[var(--ink-secondary)]">{section.summary}</p>
				{/if}
				<div class="mt-5">
					<InteractiveMetricTable
						columns={section.columns}
						rows={section.rows}
						caption={section.title}
					/>
				</div>
			{:else if section.kind === 'relighter'}
				{#if section.eyebrow}
					<div class="factory-label">{section.eyebrow}</div>
				{/if}
				<h2 class="home-band-title">{section.title}</h2>
				{#if section.summary}
					<p class="mt-2 max-w-[68ch] text-sm text-[var(--ink-secondary)]">{section.summary}</p>
				{/if}
				<div class="mt-5">
					<SpriteRelighter
						albedoSrc={projectMediaUrl(manifest.slug, section.albedoFile)}
						normalSrc={projectMediaUrl(manifest.slug, section.normalFile)}
						alt={section.alt}
						caption={section.caption}
					/>
				</div>
			{/if}
		</section>
	{/each}
</article>
