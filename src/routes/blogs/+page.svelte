<script lang="ts">
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	import BlogCard from '#lib/components/BlogCard.svelte';
	import Button from '#lib/components/Button.svelte';

	let { data }: PageProps = $props();

	let searchQuery = $state('');
	let selectedTag: string | null = $state(null);
	let showAllTags = $state(false);
	let searchInputEl: HTMLInputElement | undefined = $state();

	onMount(() => {
		const initialTag = page.url.searchParams.get('tag');
		if (initialTag) {
			selectedTag = initialTag;
		}
	});

	interface TagStat {
		tag: string;
		count: number;
	}

	const tagStats = $derived.by<TagStat[]>(() => {
		const counts: Record<string, { display: string; count: number }> = {};
		for (const post of data.posts) {
			for (const rawTag of post.tags) {
				const key = rawTag.toLowerCase().trim();
				const existing = counts[key];
				if (existing) {
					existing.count += 1;
				} else {
					counts[key] = { display: rawTag, count: 1 };
				}
			}
		}
		return Object.values(counts)
			.map((v) => ({ tag: v.display, count: v.count }))
			.sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
	});

	const visibleTags = $derived(showAllTags ? tagStats : tagStats.slice(0, 8));
	const hiddenTagCount = $derived(Math.max(0, tagStats.length - 8));

	const filteredPosts = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return data.posts.filter((post) => {
			if (selectedTag) {
				const tagMatch = post.tags.some((t) => t.toLowerCase() === selectedTag?.toLowerCase());
				if (!tagMatch) return false;
			}
			if (q) {
				const haystack = `${post.title} ${post.description} ${post.tags.join(' ')}`.toLowerCase();
				if (!haystack.includes(q)) return false;
			}
			return true;
		});
	});

	const hasActiveFilters = $derived(selectedTag !== null || searchQuery.trim().length > 0);

	function syncTagUrl(tag: string | null) {
		const url = new URL(window.location.href);
		if (tag) {
			url.searchParams.set('tag', tag);
		} else {
			url.searchParams.delete('tag');
		}
		void replaceState(url, {});
	}

	function selectTag(tag: string | null) {
		if (tag !== null && selectedTag?.toLowerCase() === tag.toLowerCase()) {
			selectedTag = null;
			syncTagUrl(null);
			return;
		}
		selectedTag = tag;
		syncTagUrl(tag);
	}

	function resetFilters() {
		searchQuery = '';
		selectedTag = null;
		syncTagUrl(null);
	}

	function handleGlobalKeydown(event: KeyboardEvent) {
		const target = event.target as HTMLElement | null;
		const isInput =
			target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

		if (event.key === '/' && !isInput && !event.metaKey && !event.ctrlKey) {
			event.preventDefault();
			searchInputEl?.focus();
		} else if (event.key === 'Escape' && document.activeElement === searchInputEl) {
			searchQuery = '';
			searchInputEl?.blur();
		}
	}
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<svelte:head>
	<title>Blogs — Gabriel Navarro</title>
	<meta
		name="description"
		content="Technical notes and journal club analyses on computational biology, foundation models, and cloud infrastructure."
	/>
</svelte:head>

<section>
	<div class="page-spacer-md"></div>
	<div class="factory-label">WRITING &amp; RESEARCH NOTES</div>
	<h1 class="factory-title factory-title-tight-bottom">Blogs &amp; Notes</h1>

	<div class="blog-controls">
		<div class="blog-search-row">
			<div class="blog-search-wrap">
				<span class="blog-search-prompt" aria-hidden="true">&gt;</span>
				<input
					bind:this={searchInputEl}
					bind:value={searchQuery}
					type="search"
					class="blog-search-input"
					placeholder="SEARCH POSTS... (PRESS /)"
					aria-label="Search blog posts"
				/>
				{#if searchQuery}
					<button
						type="button"
						class="blog-search-clear"
						aria-label="Clear search"
						onclick={() => (searchQuery = '')}
					>
						×
					</button>
				{/if}
			</div>

			<div class="blog-count-readout">
				SHOWING {filteredPosts.length} OF {data.posts.length}
			</div>
		</div>

		<div class="tag-chip-row" role="group" aria-label="Filter posts by tag">
			<button
				type="button"
				class="tag-chip"
				class:active={selectedTag === null}
				onclick={() => selectTag(null)}
			>
				ALL ({data.posts.length})
			</button>

			{#each visibleTags as item (item.tag)}
				<button
					type="button"
					class="tag-chip"
					class:active={selectedTag?.toLowerCase() === item.tag.toLowerCase()}
					onclick={() => selectTag(item.tag)}
				>
					{item.tag.toUpperCase()} ({item.count})
				</button>
			{/each}

			{#if hiddenTagCount > 0}
				<button
					type="button"
					class="tag-chip tag-chip-more"
					onclick={() => (showAllTags = !showAllTags)}
				>
					{showAllTags ? 'LESS' : `+${hiddenTagCount} MORE`}
				</button>
			{/if}
		</div>
	</div>

	<div class="projects-grid-spacer"></div>

	{#if filteredPosts.length === 0}
		<div class="factory-card factory-card-padding-lg text-center">
			<div class="factory-label justify-center">NO MATCHES</div>
			<p class="factory-card-description mb-6">
				No posts matched your current search or tag filter.
			</p>
			{#if hasActiveFilters}
				<Button variant="outline" onclick={resetFilters}>RESET FILTERS</Button>
			{/if}
		</div>
	{:else}
		<div class="masonry-columns">
			{#each filteredPosts as post, i (post.id)}
				<BlogCard index={filteredPosts.length - i - 1} {post} />
			{/each}
		</div>
	{/if}
</section>
