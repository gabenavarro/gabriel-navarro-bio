<script lang="ts">
	import Card from '#lib/components/Card.svelte';
	import type { BlogCategory } from '#lib/server/blog-frontmatter.js';
	import type { BlogSummary } from '#lib/server/blogs.js';
	import type { PostStats } from '#lib/types/engagement.js';

	interface Props {
		index: number;
		post: BlogSummary;
		stats?: PostStats;
	}

	let { index, post, stats = undefined }: Props = $props();

	const CATEGORY_LABEL: Record<BlogCategory, string> = {
		'paper-note': 'PAPER NOTE',
		essay: 'ESSAY',
		guide: 'GUIDE'
	};

	const prefix = $derived(String(index + 1).padStart(2, '0'));
	const categoryLabel = $derived(CATEGORY_LABEL[post.category] ?? 'NOTE');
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
	const visibleTags = $derived(post.tags.slice(0, 3).map((t) => t.toUpperCase()));
</script>

<Card {href} interactive padding="md">
	<div class="factory-label">{prefix} / {categoryLabel}</div>
	{#if post.image}
		<div class="factory-card-media">
			<img
				src={post.image}
				alt={post.title}
				width="800"
				height="500"
				class="factory-card-image"
				loading="lazy"
				decoding="async"
			/>
		</div>
	{/if}
	<h3 class="factory-card-title">{post.title}</h3>
	<p class="factory-card-description">{post.description}</p>
	{#if visibleTags.length > 0}
		<div class="blog-card-tags">
			{#each visibleTags as tag (tag)}
				<span class="blog-card-tag">{tag}</span>
			{/each}
		</div>
	{/if}
	<div class="factory-card-meta">
		<span>{shortDate} · {post.readingTimeMinutes} MIN</span>
		<span class="factory-card-meta-right">
			{#if stats && (stats.likes > 0 || stats.commentsCount > 0)}
				<span class="blog-card-stats">
					♥ {stats.likes}
					{#if stats.commentsCount > 0}
						· {stats.commentsCount}c
					{/if}
				</span>
			{/if}
			<span class="factory-card-read" aria-hidden="true">↗</span>
		</span>
	</div>
</Card>
