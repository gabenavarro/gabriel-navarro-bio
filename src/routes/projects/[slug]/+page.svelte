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
	title={`${projectTitle} | Gabriel Navarro`}
	description={projectSubtitle}
	canonicalPath={`/projects/${data.slug}`}
	ogImagePath="/og/projects.png"
/>

<section class="factory-container py-8">
	{#if parsedManifest}
		<ProjectCaseStudy manifest={parsedManifest} />
	{:else}
		<h1 class="factory-title">{projectTitle}</h1>
		<p class="mt-3 max-w-[65ch] text-[var(--ink-secondary)]">
			{projectSubtitle}
		</p>
	{/if}
</section>
