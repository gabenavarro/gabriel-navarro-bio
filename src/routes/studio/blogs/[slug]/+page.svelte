<script lang="ts">
	import type { PageProps } from './$types';
	import BlogDetail from '#lib/components/BlogDetail.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';

	let { data }: PageProps = $props();
</script>

<SeoHead
	title={`[Preview] ${data.post.title}`}
	description="Private preview"
	canonicalPath={`/studio/blogs/${data.post.slug}`}
	noindex={true}
/>

<div
	class="border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-2 text-center font-mono text-xs text-[var(--ink-secondary)]"
>
	PRIVATE PREVIEW — NOT INDEXED · VISIBILITY: {data.effectiveVisibility.toUpperCase()}
	{#if data.validationIssues.length > 0}
		· {data.validationIssues.length} HTML/SVG validation issue(s)
	{/if}
	· <a href="/studio" class="underline">Back to Studio</a>
</div>

<BlogDetail post={data.post} />
