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

<section class="factory-container py-12">
	<h1 class="factory-title">{projectTitle}</h1>
	<p class="mt-3 max-w-[65ch] text-[var(--ink-secondary)]">
		{projectSubtitle}
	</p>
	<pre
		class="mt-8 overflow-x-auto rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 font-mono text-xs">{JSON.stringify(
			data.manifest,
			null,
			2
		)}</pre>
</section>
