<script lang="ts">
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	import BlogCard from '#lib/components/BlogCard.svelte';
	import Button from '#lib/components/Button.svelte';

	let { data }: PageProps = $props();

	const activeTag = $derived(browser ? page.url.searchParams.get('tag') : null);
	const filteredPosts = $derived(
		activeTag
			? data.posts.filter((p) => p.tags.some((t) => t.toLowerCase() === activeTag.toLowerCase()))
			: data.posts
	);
</script>

<svelte:head>
	<title>Blogs — Gabriel Navarro</title>
	<meta
		name="description"
		content="Technical notes and journal club analyses on computational biology, foundation models, and cloud infrastructure."
	/>
</svelte:head>

<section>
	<div class="page-spacer-md"></div>
	<h1 class="factory-title factory-title-tight-bottom">BLOGS</h1>
	<h1 class="factory-title factory-title-tight-top">&amp; MORE</h1>

	{#if activeTag}
		<div class="mt-4 flex items-center gap-4">
			<span class="factory-label mb-0">FILTERED BY: {activeTag.toUpperCase()}</span>
			<Button variant="ghost" href="/blogs">CLEAR FILTER ×</Button>
		</div>
	{/if}

	<div class="projects-grid-spacer"></div>

	<div class="masonry-columns">
		{#each filteredPosts as post, i (post.id)}
			<BlogCard index={filteredPosts.length - i - 1} {post} />
		{/each}
	</div>
</section>
