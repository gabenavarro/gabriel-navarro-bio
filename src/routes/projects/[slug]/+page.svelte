<script lang="ts">
	import type { PageProps } from './$types';
	import SeoHead from '#lib/components/SeoHead.svelte';

	let { data }: PageProps = $props();

	const projectTitle = $derived(
		typeof data.manifest.title === 'string' && data.manifest.title.trim()
			? data.manifest.title
			: data.slug
	);
	const projectSubtitle = $derived(
		typeof data.manifest.subtitle === 'string' ? data.manifest.subtitle : ''
	);
</script>

<SeoHead
	title={`${projectTitle} | Gabriel Navarro`}
	description={projectSubtitle}
	canonicalPath={`/projects/${data.slug}`}
	ogImagePath="/og/projects.png"
/>

<section class="factory-container py-12">
	<h1 class="factory-title">{projectTitle}</h1>
	<p class="mt-3 max-w-[65ch] text-[var(--ink-secondary)]">
		{projectSubtitle}
	</p>
</section>
