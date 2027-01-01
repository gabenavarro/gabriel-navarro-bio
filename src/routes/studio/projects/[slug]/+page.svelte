<script lang="ts">
	import type { PageProps } from './$types';
	import ProjectCaseStudy from '#lib/components/projects/ProjectCaseStudy.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import { parseProjectManifest } from '#lib/types/project-manifest.js';

	let { data }: PageProps = $props();

	const parsedManifest = $derived(parseProjectManifest(data.manifest, data.slug));
	const projectTitle = $derived(
		parsedManifest?.title ??
			(typeof data.manifest.title === 'string' && data.manifest.title.trim()
				? data.manifest.title
				: data.slug)
	);
	const projectSubtitle = $derived(
		parsedManifest?.subtitle ??
			(typeof data.manifest.subtitle === 'string' ? data.manifest.subtitle : '')
	);
</script>

<SeoHead
	title={`[Preview] ${projectTitle}`}
	description="Private project preview"
	canonicalPath={`/studio/projects/${data.slug}`}
	noindex={true}
/>

<div
	class="border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-2 text-center font-mono text-xs text-[var(--ink-secondary)]"
>
	PRIVATE PROJECT PREVIEW — NOT INDEXED · VISIBILITY: {data.effectiveVisibility.toUpperCase()} ·
	<a href="/studio" class="underline">Back to Studio</a>
</div>

<section class="factory-container py-8">
	{#if parsedManifest}
		<ProjectCaseStudy manifest={parsedManifest} />
	{:else}
		<h1 class="factory-title">{projectTitle}</h1>
		<p class="mt-3 max-w-[65ch] text-[var(--ink-secondary)]">
			{projectSubtitle}
		</p>
	{/if}

	<details class="mt-10 rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4">
		<summary class="cursor-pointer font-mono text-xs font-semibold text-[var(--ink-secondary)]">
			RAW MANIFEST JSON
		</summary>
		<pre class="mt-4 overflow-x-auto font-mono text-xs">{JSON.stringify(
				data.manifest,
				null,
				2
			)}</pre>
	</details>
</section>
