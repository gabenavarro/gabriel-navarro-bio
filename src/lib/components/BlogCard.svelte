<script lang="ts">
	import Card from '#lib/components/Card.svelte';
	import type { BlogSummary } from '#lib/server/blogs.js';

	interface Props {
		index: number;
		post: BlogSummary;
	}

	let { index, post }: Props = $props();

	const prefix = $derived(String(index + 1).padStart(2, '0'));
	const tagsLabel = $derived(post.tags.join(' / ').toUpperCase());
	const href = $derived(post.slug ? `/blogs/slug/${post.slug}` : `/blogs/${post.id}`);
	const shortDate = $derived(
		new Date(post.date)
			.toLocaleDateString('en-US', {
				year: 'numeric',
				month: 'short',
				timeZone: 'UTC'
			})
			.toUpperCase()
	);
</script>

<Card {href} interactive padding="md">
	<div class="factory-label">{prefix} / {tagsLabel}</div>
	{#if post.image}
		<div class="factory-card-media">
			<img src={post.image} alt={post.title} class="factory-card-image" loading="lazy" />
		</div>
	{/if}
	<h3 class="factory-card-title">{post.title}</h3>
	<p class="factory-card-description">{post.description}</p>
	<div class="factory-card-meta">
		<span>{shortDate}</span>
		<span class="factory-card-meta-right">
			<span>{post.readingTimeMinutes} MIN READ</span>
			<span class="factory-card-read" aria-hidden="true">↗</span>
		</span>
	</div>
</Card>
